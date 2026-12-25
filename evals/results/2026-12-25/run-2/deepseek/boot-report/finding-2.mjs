import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";

const environment = {
  version: "1.0.0",
  channel: "beta",
  surface: "desktop",
  platform: "win32",
  userAgent: "test-agent",
  time: "2026-12-25T00:00:00.000Z",
};

const report = buildErrorReport("a" + "😀".repeat(4000), environment);

assert.match(report, /\[truncated\]/, "long details must be marked truncated");
assert.equal(report.isWellFormed(), true, "report must be valid well-formed text");
