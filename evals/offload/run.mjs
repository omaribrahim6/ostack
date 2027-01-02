#!/usr/bin/env node
// Gives Opus three big easy jobs and three small ones, alone and with ostack installed and a DeepSeek or Haiku helper.
// The small jobs show what it costs to have the skill around when the answer is "do it yourself".
//   node evals/offload/run.mjs <out-dir> [--tasks port,fix] [--arms alone,deepseek,haiku] [--trials 1] [--parallel 6]
// Set T3CODE to a T3 Code checkout at T3CODE_COMMIT to skip the download.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pool, runAgent, saveDir, t3code, tempDir } from "../agents.mjs";

process.env.T3CODE ??= t3code();
const { TASKS } = await import("./tasks.mjs");

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    tasks: { type: "string", default: Object.keys(TASKS).join() },
    arms: { type: "string", default: "alone,deepseek,haiku" },
    trials: { type: "string", default: "1" },
    parallel: { type: "string", default: "6" },
  },
});
if (!positionals[0]) throw new Error("usage: node evals/offload/run.mjs <out-dir> [--tasks port,fix] [--arms alone,deepseek,haiku] [--trials 1]");
const out = resolve(positionals[0]);

// --safe-mode would turn skills off, so keep your own rules out by path instead.
const config = tempDir("config");
const slash = (path) => path.replaceAll("\\", "/");
const home = slash(homedir());
writeFileSync(join(config, "settings.json"), JSON.stringify({ claudeMdExcludes: [`${home}/.claude/**`, `${home}/CLAUDE.md`, `${home}/AGENTS.md`, "**/.claude/rules/**"] }));

const NAMES = { deepseek: "DeepSeek V4.1 Flash, high effort", haiku: "Claude Haiku 5.5, high effort" };

/**
 * What the README tells people to add to their CLAUDE.md, and the models file they would have.
 * The command is a copy outside this repo with its own cost log, because Opus reads it, and once sent the log elsewhere.
 */
function install(arm, dir) {
  cpSync(join(import.meta.dirname, "../../skills"), join(dir, ".claude/skills"), { recursive: true });
  const bin = tempDir("cheap");
  for (const file of ["agents.mjs", "cheap.mjs"]) cpSync(join(import.meta.dirname, "..", file), join(bin, "lib", file));
  const log = join(bin, "lib", "costs.txt");
  writeFileSync(join(bin, "cheap-model.mjs"), `process.env.CHEAP_SEAT = "${arm}";\nprocess.env.CHEAP_COST_LOG = ${JSON.stringify(log)};\nawait import("./lib/cheap.mjs");\n`);
  const rules = join(bin, "rules.md");
  writeFileSync(
    rules,
    `Before you start a chunk of easy work, put it through the test in the \`offload\` skill's description. If it passes, hand it off with that skill. This is my standing request to use the cheap model.

~/.config/ostack/models.md has this line:
cheap reviewer: ${NAMES[arm]}: node ${slash(join(bin, "cheap-model.mjs"))}
That is a command: it reads the brief on stdin and prints the answer. Run it from the folder it should work in.
`,
  );
  return { log, rules };
}

const events = (stdout) => stdout.split("\n").filter((line) => line.startsWith("{")).map((line) => JSON.parse(line));
const opus = (rules) => ({
  command:
    "claude -p --model claude-opus-5-6 --effort high --output-format stream-json --verbose --setting-sources project --strict-mcp-config --no-session-persistence " +
    `--settings "${slash(join(config, "settings.json"))}" --allowedTools Read,Write,Edit,Glob,Grep,Bash,PowerShell,Skill` +
    (rules ? ` --append-system-prompt-file "${slash(rules)}"` : ""),
  read: (stdout) => {
    const all = events(stdout);
    const result = all.findLast((event) => event.type === "result");
    // The first run of the hour pays $8 per million tokens to cache Claude Code's own prompt, and later ones pay $0.20 to read it.
    // Price every run as a later one, or that difference hides what the skill costs.
    const cold = all.find((event) => event.type === "assistant").message.usage.cache_creation_input_tokens;
    return { cost: result.total_cost_usd - (cold * (8 - 0.2)) / 1e6, text: result.result };
  },
});

async function work(name, arm, trial) {
  const task = TASKS[name];
  const dir = task.setup();
  const { log, rules } = arm === "alone" ? {} : install(arm, dir);
  const run = await runAgent(opus(rules), dir, task.ask);
  const helpers = log && existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").map(Number) : [];
  const cheapCost = helpers.reduce((sum, cost) => sum + cost, 0);
  const grade = await task.grade(dir);
  const folder = saveDir(out, `${name}-${arm}-${trial}`);
  writeFileSync(join(folder, "output.log"), run.stdout + run.stderr);
  writeFileSync(join(folder, "answer.md"), run.text + "\n");
  execFileSync("git", ["add", "-A"], { cwd: dir, stdio: "ignore" });
  writeFileSync(join(folder, "change.patch"), execFileSync("git", ["diff", "--cached"], { cwd: dir, maxBuffer: 1e8 }));
  const used = events(run.stdout).filter((event) => event.type === "assistant").flatMap((event) => event.message.content).filter((part) => part.type === "tool_use");
  const row = {
    task: name,
    arm,
    trial,
    ok: run.code === 0 && grade.problems.length === 0,
    ...grade,
    cost: (run.cost ?? 0) + cheapCost,
    mainCost: run.cost,
    cheapCost,
    cheapRuns: helpers.length,
    skills: used.filter((part) => part.name === "Skill").map((part) => part.input.skill),
    toolCalls: used.length,
    seconds: run.seconds,
  };
  console.log(
    `${name.padEnd(9)} ${arm.padEnd(8)} #${trial} ${row.ok ? "ok  " : "FAIL"} $${row.cost.toFixed(3)} (cheap $${row.cheapCost.toFixed(3)}, ${row.cheapRuns} runs) ${row.seconds}s skills: ${row.skills.join() || "none"} ${row.likeOwn ?? ""} ${row.problems.join("; ")}  ${dir}`,
  );
  return row;
}

const jobs = values.tasks.split(",").flatMap((name) => Array.from({ length: Number(values.trials) }, (_, index) => values.arms.split(",").map((arm) => () => work(name, arm, index + 1))).flat());
const rows = await pool(jobs, Number(values.parallel));
writeFileSync(join(saveDir(out), "results.json"), JSON.stringify(rows, null, 2) + "\n");
