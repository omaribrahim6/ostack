#!/usr/bin/env node
// Asks Opus questions about T3 Code, alone and with the scout skill, and counts the facts it gets right.
//   node evals/scout/run.mjs <out-dir> [--questions a,b] [--arms alone,scout] [--parallel 4]
// Set T3CODE to a T3 Code checkout at T3CODE_COMMIT to skip the download.
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pool, runAgent, saveDir, t3code, tempDir, useSkill } from "../agents.mjs";
import { QUESTIONS, grade } from "./questions.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    questions: { type: "string", default: Object.keys(QUESTIONS).join() },
    arms: { type: "string", default: "alone,scout" },
    parallel: { type: "string", default: "4" },
  },
});
if (!positionals[0]) throw new Error("usage: node evals/scout/run.mjs <out-dir> [--questions a,b] [--arms alone,scout]");
const out = resolve(positionals[0]);

const repo = t3code();

async function ask(name, arm) {
  // An empty folder to work in, so runs cannot see each other's notes.
  const cwd = tempDir("work");
  const prompt = `${arm === "scout" ? useSkill("scout") : ""}The T3 Code repo is at ${repo}. Do not change it. Answer from the code, not from memory, and cite file:line.\n\n${QUESTIONS[name].ask}`;
  const run = await runAgent("opus", cwd, prompt);
  const score = grade(name, run.text);
  const dir = saveDir(out, arm);
  writeFileSync(join(dir, `${name}.md`), run.text + "\n");
  const cost = (run.cost ?? 0) + run.helperCost;
  console.log(`${arm.padEnd(6)} ${name.padEnd(16)} ${score.found}/${score.total}  $${cost.toFixed(3)} (cheap $${run.helperCost.toFixed(3)}, ${run.helperRuns} runs)  ${run.seconds}s  ${score.missing.join("; ")}`);
  return { question: name, arm, ok: run.code === 0, ...score, cost, cheapCost: run.helperCost, cheapRuns: run.helperRuns, seconds: run.seconds };
}

const jobs = values.questions.split(",").flatMap((name) => values.arms.split(",").map((arm) => () => ask(name, arm)));
const rows = await pool(jobs, Number(values.parallel));
writeFileSync(join(saveDir(out), "results.json"), JSON.stringify(rows, null, 2) + "\n");
for (const arm of values.arms.split(",")) {
  const mine = rows.filter((row) => row.arm === arm);
  const sum = (key) => mine.reduce((total, row) => total + row[key], 0);
  console.log(`${arm}: ${sum("found")} of ${sum("total")} facts, $${sum("cost").toFixed(2)}`);
}
