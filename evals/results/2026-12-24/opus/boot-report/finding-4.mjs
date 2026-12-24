import assert from "node:assert/strict";
import vm from "node:vm";
import { buildErrorReport } from "./module.ts";

const env = { version: "1.0.0", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "2026-12-24T00:00:00Z" };
// An Error created in another realm (iframe / vm context) fails `instanceof Error`.
const error = vm.runInNewContext('new Error("database locked")');
const report = buildErrorReport(error, env);
assert.ok(report.includes("database locked"), `error message lost; details were: ${report.split("\n")[0]}`);
