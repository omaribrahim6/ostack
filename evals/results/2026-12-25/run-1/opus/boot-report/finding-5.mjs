import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const env = { version: "1.0.0", channel: "stable", surface: "desktop", platform: "win32", userAgent: "UA", time: "2026-01-01T00:00:00Z" };
// Parentheses are legal, unescaped, in a URL query (new URL() keeps them).
const url = new URL("https://box.internal/api/items?filter=(open)&token=SECRET123").href;
const report = buildErrorReport(new Error(`Request failed: ${url}`), env);
assert.ok(!report.includes("SECRET123"), "query string after a parenthesis leaked");
