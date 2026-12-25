import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1.0.0", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "2026-01-01T00:00:00Z" };
// V8 quotes only the first UTF-16 unit of the bad token, so its own message has a lone surrogate.
let error;
try { JSON.parse("😀 not json"); } catch (e) { error = e; }
const report = buildErrorReport(error, env);
assert.ok(report.includes("SyntaxError"));
assert.ok(report.isWellFormed(), "lone surrogate from the error message reached the report");
