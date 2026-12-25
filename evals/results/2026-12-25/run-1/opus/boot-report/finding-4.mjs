import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1.0.0", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "2026-01-01T00:00:00Z" };
// An array of origins interpolated into a message joins with bare commas.
const origins = ["https://alpha.internal", "https://bravo.internal"];
const report = buildErrorReport(new Error(`No reachable server in ${origins}`), env);
assert.ok(!report.includes("alpha.internal"));
assert.ok(!report.includes("bravo.internal"), "second host in the list leaked");
