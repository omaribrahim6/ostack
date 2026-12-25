import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1.0.0", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "2026-01-01T00:00:00Z" };
// A query string does not need an "=".
const report = buildErrorReport(new Error("Request failed: https://box.internal/pair?SECRET123"), env);
assert.ok(!report.includes("SECRET123"), "query string without = leaked");
