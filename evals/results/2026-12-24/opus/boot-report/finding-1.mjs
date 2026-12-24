import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";

const env = { version: "1.0.0", channel: "stable", surface: "web", platform: "win32", userAgent: "UA", time: "2026-12-24T00:00:00Z" };
// "Error: " is 7 chars, so the emoji's high surrogate lands at index 5999, the last kept char.
const error = new Error("x".repeat(5992) + "😀 more detail");
error.stack = undefined;
const report = buildErrorReport(error, env);
assert.ok(report.includes("[truncated]"));
assert.ok(report.isWellFormed(), "report contains a lone surrogate (invalid UTF-16, not valid text)");
