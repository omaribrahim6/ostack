import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";
const environment = { version: "1", channel: "x", surface: "web", platform: "p", userAgent: "u", time: "t" };
assert.match(buildErrorReport(`${"x".repeat(5_999)}😀 tail`, environment), /^x{5999}\n\[truncated\]\n/);
