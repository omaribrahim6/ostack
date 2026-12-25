import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "now" };
// A settings file zero-filled by a crash, parsed at startup.
let error;
try { JSON.parse("\0".repeat(16)); } catch (e) { error = e; }
const report = buildErrorReport(error, env);
assert.ok(!report.includes("\0"), "report contains NUL characters: " + JSON.stringify(report.slice(0, 80)));
