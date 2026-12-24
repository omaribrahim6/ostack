#!/usr/bin/env node
// Runs reviewers on the cases and grades their repros. Every reviewer gets the same brief.
//   node evals/run.mjs <out-dir> [--seats deepseek,opus] [--cases snooze,usage-pool] [--parallel 6]
// Reviewers use your own logins and work in new folders under the system temp directory.
// `fable` runs only when you name it, since it can bill usage credits.
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { CASES, grade } from "./grade.mjs";

const claude = (model) => ({
  command: `claude -p --model ${model} --effort high --safe-mode --output-format json --allowedTools Read,Write,Edit,Glob,Grep,Bash,PowerShell`,
  cost: (out) => JSON.parse(out).total_cost_usd,
});
const SEATS = {
  deepseek: {
    command: "opencode run --standalone --archived --auto --format json -m opencode-go/deepseek-v4.1-flash#high",
    // OpenCode Go is a flat subscription and reports $0, so price the tokens at DeepSeek's off-peak API rates.
    cost: (out) =>
      out
        .split("\n")
        .filter((line) => line.includes('"step_finish"'))
        .map((line) => JSON.parse(line).part.tokens)
        .reduce(
          (sum, t) => sum + (t.input * 0.15 + (t.output + t.reasoning) * 0.6 + t.cache.read * 0.003) / 1e6,
          0,
        ),
  },
  opus: claude("claude-opus-5-5"),
  fable: claude("claude-fable-5-2"),
};

const allCases = readdirSync(CASES, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    seats: { type: "string", default: "deepseek,opus" },
    cases: { type: "string", default: allCases.join() },
    parallel: { type: "string", default: "6" },
  },
});
if (!positionals[0]) {
  throw new Error("usage: node evals/run.mjs <out-dir> [--seats a,b] [--cases x,y] [--parallel n]");
}
const out = resolve(positionals[0]);
const brief = readFileSync(join(import.meta.dirname, "brief.md"), "utf8");

function runReviewer(seat, cwd, prompt) {
  return new Promise((done) => {
    // An empty config home keeps your own OpenCode rules and plugins out, as --safe-mode does for Claude.
    const env = { ...process.env, XDG_CONFIG_HOME: join(cwd, ".config") };
    const child = spawn(SEATS[seat].command, { cwd, env, shell: true, timeout: 15 * 60_000 });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (code) => done({ code, stdout, stderr }));
    child.stdin.end(prompt);
  });
}

async function review({ seat, name }) {
  const cwd = mkdtempSync(join(tmpdir(), "ostack-eval-"));
  writeFileSync(join(cwd, "package.json"), '{"type":"module"}');
  copyFileSync(join(CASES, name, "buggy.ts"), join(cwd, "module.ts"));
  const started = Date.now();
  const run = await runReviewer(seat, cwd, `${brief}\n${readFileSync(join(CASES, name, "intent.md"), "utf8")}`);
  const seconds = Math.round((Date.now() - started) / 1000);

  const dir = join(out, seat, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "output.log"), run.stdout + run.stderr);
  const findings = readdirSync(cwd)
    .filter((file) => /^finding-\d+\.mjs$/.test(file))
    .sort()
    .map((file) => {
      copyFileSync(join(cwd, file), join(dir, file));
      return { file, verdict: grade(name, join(cwd, file)) };
    });
  let cost = null;
  try {
    cost = SEATS[seat].cost(run.stdout);
  } catch {}

  const count = (verdict) => findings.filter((finding) => finding.verdict === verdict).length;
  const row = {
    case: name,
    seat,
    ok: run.code === 0,
    caught: count("caught") > 0,
    other: count("other"),
    disproved: count("disproved"),
    seconds,
    cost,
    findings,
  };
  const status = row.ok ? (row.caught ? "caught" : "missed") : `failed (exit ${run.code})`;
  console.log(
    `${seat.padEnd(9)} ${name.padEnd(17)} ${status}  other ${row.other}  disproved ${row.disproved}  ${seconds}s  $${cost?.toFixed(4) ?? "?"}`,
  );
  return row;
}

const queue = values.cases
  .split(",")
  .flatMap((name) => values.seats.split(",").map((seat) => ({ seat, name })));
const rows = [];
await Promise.all(
  Array.from({ length: Number(values.parallel) }, async () => {
    while (queue.length) rows.push(await review(queue.shift()));
  }),
);
rows.sort((a, b) => a.case.localeCompare(b.case) || a.seat.localeCompare(b.seat));
writeFileSync(join(out, "results.json"), JSON.stringify(rows, null, 2) + "\n");
