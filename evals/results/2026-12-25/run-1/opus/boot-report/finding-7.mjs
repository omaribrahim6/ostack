import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1.0.0", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "2026-01-01T00:00:00Z" };
// Real Node DNS failure, as raised by any desktop network call; .invalid never resolves.
import { lookup } from "node:dns/promises";
const error = await lookup("private-box.invalid").then(() => null, (e) => e);
const cause = error ?? new Error("getaddrinfo ENOTFOUND private-box.invalid");
const report = buildErrorReport(new TypeError("fetch failed", { cause }), env);
assert.ok(report.includes("Caused by:"));
assert.ok(!report.includes("private-box.invalid"), "host without a scheme leaked");
