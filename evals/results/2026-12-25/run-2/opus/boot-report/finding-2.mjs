import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1", channel: "stable", surface: "web", platform: "win32", userAgent: "UA", time: "now" };
const report = buildErrorReport(new Error("Failed to fetch https://box.local/api?filter=(active)&token=s3cr3t"), env);
assert.ok(!report.includes("s3cr3t"), "query string after a parenthesis leaked:\n" + report);
