import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1", channel: "stable", surface: "web", platform: "win32", userAgent: "UA", time: "now" };
// Valid input; one of the two alignments puts an emoji across the cut.
for (const pad of ["", "a"]) {
  const report = buildErrorReport(pad + "😀".repeat(5000), env);
  assert.ok(report.includes("[truncated]"));
  assert.ok(report.isWellFormed(), "truncation left half of an emoji (lone surrogate)");
}
