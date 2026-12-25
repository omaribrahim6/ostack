import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1.0.0", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "2026-01-01T00:00:00Z" };
// A settings file zero-filled by a crash: V8 echoes the raw NULs in the message.
let error;
try { JSON.parse("\0".repeat(64)); } catch (e) { error = e; }
const report = buildErrorReport(error, env);
assert.ok(report.includes("SyntaxError"));
assert.ok(!report.includes("\0"), "NUL character reached the copied report");
