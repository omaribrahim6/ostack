#!/usr/bin/env node
// Runs reviewers on the cases and grades their repros. Every reviewer gets the same brief.
//   node evals/run.mjs <out-dir> [--seats deepseek,opus] [--cases snooze,usage-pool] [--parallel 6]
// Reviewers use your own logins and work in new folders under the system temp directory.
// `fable` runs only when you name it, since it can bill usage credits.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pool, runAgent, tempDir } from "./agents.mjs";
import { CASES, grade } from "./grade.mjs";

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

async function review({ seat, name }) {
  const cwd = tempDir("ostack-eval");
  writeFileSync(join(cwd, "package.json"), '{"type":"module"}');
  copyFileSync(join(CASES, name, "buggy.ts"), join(cwd, "module.ts"));
  const run = await runAgent(seat, cwd, `${brief}\n${readFileSync(join(CASES, name, "intent.md"), "utf8")}`);
  const { cost, seconds } = run;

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

const jobs = values.cases
  .split(",")
  .flatMap((name) => values.seats.split(",").map((seat) => () => review({ seat, name })));
const rows = await pool(jobs, Number(values.parallel));
rows.sort((a, b) => a.case.localeCompare(b.case) || a.seat.localeCompare(b.seat));
writeFileSync(join(out, "results.json"), JSON.stringify(rows, null, 2) + "\n");
