#!/usr/bin/env node
// Plants 12 comments that contradict their code in 108 T3 Code files, then asks Opus to find them all, alone and with sweep.
//   node evals/sweep/run.mjs <out-dir> [--arms alone,sweep] [--trials 1]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pool, runAgent, saveDir, t3code, tempDir, useSkill } from "../agents.mjs";
import { PLANTS, grade, plant } from "./plants.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { arms: { type: "string", default: "alone,sweep" }, seat: { type: "string", default: "opus" }, trials: { type: "string", default: "1" } },
});
if (!positionals[0]) throw new Error("usage: node evals/sweep/run.mjs <out-dir> [--arms alone,sweep] [--seat opus] [--trials 1]");
const out = resolve(positionals[0]);
const source = join(t3code(), "apps/server/src");
const files = readFileSync(join(import.meta.dirname, "files.txt"), "utf8").trim().split("\n");

const ASK = `Find every comment in src/ that contradicts the code it describes: the comment says one thing and the code does another. Read every file, since no search will find these. A comment that is only vague, incomplete or out of date in its wording does not count.

Change nothing. End with one line for each one you found: path:line, then what the comment says and what the code does.`;

function project() {
  const dir = tempDir("audit");
  const planted = [];
  for (const file of files) {
    let text = readFileSync(join(source, file), "utf8").replaceAll("\r\n", "\n");
    const edit = PLANTS.find((one) => one.file === file);
    if (edit) {
      const done = plant(text, edit);
      text = done.text;
      planted.push({ file, lines: done.lines });
    }
    mkdirSync(dirname(join(dir, "src", file)), { recursive: true });
    writeFileSync(join(dir, "src", file), text);
  }
  if (planted.length !== PLANTS.length) throw new Error("a planted file is missing from files.txt");
  return { dir, planted };
}

async function audit(arm, trial) {
  const { dir, planted } = project();
  const run = await runAgent(values.seat, dir, (arm === "sweep" ? useSkill("sweep") : "") + ASK);
  const score = grade(run.text, planted);
  writeFileSync(join(saveDir(out, arm), `${trial}.md`), run.text + "\n");
  const cost = (run.cost ?? 0) + run.helperCost;
  console.log(
    `${arm.padEnd(6)} #${trial}  ${score.found.length}/${planted.length}  $${cost.toFixed(3)} (cheap $${run.helperCost.toFixed(3)}, ${run.helperRuns} runs)  ${run.seconds}s  exit ${run.code}\n` +
      `  missed: ${score.missed.join(", ")}\n  extras: ${score.extras.join(", ")}\n  in ${dir}`,
  );
  return { arm, trial, seat: values.seat, ok: run.code === 0, ...score, cost, cheapCost: run.helperCost, cheapRuns: run.helperRuns, seconds: run.seconds };
}

const jobs = Array.from({ length: Number(values.trials) }, (_, index) => values.arms.split(",").map((arm) => () => audit(arm, index + 1))).flat();
const rows = await pool(jobs, 2);
writeFileSync(join(saveDir(out), "results.json"), JSON.stringify(rows, null, 2) + "\n");
