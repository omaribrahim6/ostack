#!/usr/bin/env node
// The cheap model as a command: reads a brief on stdin, prints the answer, and logs what it cost.
// CHEAP_SEAT picks another model from SEATS.
import { appendFileSync, readFileSync } from "node:fs";
import { runAgent } from "./agents.mjs";

const log = process.env.CHEAP_COST_LOG;
const run = await runAgent(process.env.CHEAP_SEAT ?? "deepseek", process.cwd(), readFileSync(0, "utf8"));
if (log) appendFileSync(log, `${run.cost ?? 0}\n`);
console.log(run.text || run.stderr);
process.exit(run.code ?? 1);
