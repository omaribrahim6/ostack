import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "now" };
// Same text Node produces for a refused connection to a private machine.
const report = buildErrorReport(new Error("connect ECONNREFUSED 192.168.1.20:3773"), env);
assert.ok(!report.includes("192.168.1.20"), "host leaked:\n" + report);
