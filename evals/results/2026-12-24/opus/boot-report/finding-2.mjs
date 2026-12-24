import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";

const env = { version: "1.0.0", channel: "stable", surface: "web", platform: "win32", userAgent: "UA", time: "2026-12-24T00:00:00Z" };
const error = new Error("Pairing failed for https://box.lan/pair?abc123secret");
error.stack = undefined;
const report = buildErrorReport(error, env);
assert.ok(!report.includes("abc123secret"), "query string without '=' was not stripped");
