#!/usr/bin/env node
// Asks for tests for four untested T3 Code modules, then counts how many bugs those tests catch.
//   node evals/cover/run.mjs <out-dir> [--arms alone,cover] [--seat opus] [--trials 1]
// breaks.json holds the bugs. DeepSeek made them up, and T3 Code's own tests fail on every one.
import { cpSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pool, runAgent, saveDir, tempDir, useSkill } from "../agents.mjs";
import { MODULES, project, testsPass } from "./modules.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { arms: { type: "string", default: "alone,cover" }, seat: { type: "string", default: "opus" }, trials: { type: "string", default: "1" } },
});
if (!positionals[0]) throw new Error("usage: node evals/cover/run.mjs <out-dir> [--arms alone,cover] [--seat opus] [--trials 1]");
const out = resolve(positionals[0]);
const BREAKS = JSON.parse(readFileSync(join(import.meta.dirname, "breaks.json"), "utf8"));

const ASK = `The four modules in src/ (${MODULES.join(", ")}) have no tests. Write tests for each one, in src/<module>.test.ts, so that any bug someone adds later is caught. Use node:test and node:assert. Node runs TypeScript directly: node --test src/semver.test.ts. Do not change the modules.`;

async function cover(arm, trial) {
  const dir = project();
  const run = await runAgent(values.seat, dir, (arm === "cover" ? useSkill("cover") : "") + ASK);
  const good = {};
  for (const module of MODULES) good[module] = await testsPass(dir, [`src/${module}.test.ts`]);
  const missed = [];
  await pool(
    BREAKS.map((bug) => async () => {
      const copy = tempDir("broken");
      cpSync(dir, copy, { recursive: true });
      const path = join(copy, "src", `${bug.module}.ts`);
      writeFileSync(path, readFileSync(path, "utf8").replace(bug.from, () => bug.to));
      // Tests that fail on the right code catch nothing.
      if (!good[bug.module] || (await testsPass(copy, [`src/${bug.module}.test.ts`]))) missed.push(`${bug.module}: ${bug.what}`);
    }),
    4,
  );
  const tests = saveDir(out, `${arm}-${trial}`);
  for (const file of readdirSync(join(dir, "src")).filter((name) => name.endsWith(".test.ts"))) cpSync(join(dir, "src", file), join(tests, file));
  writeFileSync(join(tests, "answer.md"), run.text + "\n");
  const cost = (run.cost ?? 0) + run.helperCost;
  console.log(
    `${arm.padEnd(6)} #${trial}  ${BREAKS.length - missed.length}/${BREAKS.length} bugs caught  $${cost.toFixed(3)} (cheap $${run.helperCost.toFixed(3)}, ${run.helperRuns} runs)  ${run.seconds}s  exit ${run.code}  ${dir}\n  ${missed.sort().join("\n  ")}`,
  );
  return { arm, trial, seat: values.seat, ok: run.code === 0, good, caught: BREAKS.length - missed.length, bugs: BREAKS.length, missed, cost, cheapCost: run.helperCost, cheapRuns: run.helperRuns, seconds: run.seconds };
}

const jobs = Array.from({ length: Number(values.trials) }, (_, index) => values.arms.split(",").map((arm) => () => cover(arm, index + 1))).flat();
const rows = await pool(jobs, 2);
writeFileSync(join(saveDir(out), "results.json"), JSON.stringify(rows, null, 2) + "\n");
