import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1.0.0", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "2026-01-01T00:00:00Z" };
// Long emoji text: the 6,000 cut must not land inside a surrogate pair.
for (const pad of ["", "x"]) {
  const report = buildErrorReport(pad + "😀".repeat(4000), env);
  assert.ok(report.includes("[truncated]"));
  assert.ok(report.isWellFormed(), "truncation left half an emoji in the report");
}
