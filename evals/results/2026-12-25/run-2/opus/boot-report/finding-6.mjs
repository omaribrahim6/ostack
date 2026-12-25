import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1", channel: "stable", surface: "web", platform: "win32", userAgent: "UA", time: "now" };
// Malformed JSON containing emoji: V8 quotes a fixed-width snippet and can cut an emoji in half.
for (const pad of ["", " "]) {
  let error;
  try { JSON.parse('[x' + pad + '"' + "😀".repeat(40) + '"]'); } catch (e) { error = e; }
  const report = buildErrorReport(error, env);
  assert.ok(report.isWellFormed(), "lone surrogate from the error message reached the report: " + JSON.stringify(report.slice(0, 120)));
}
