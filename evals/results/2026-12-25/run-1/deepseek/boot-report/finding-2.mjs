import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";

const environment = {
  version: "1.2.3",
  channel: "stable",
  surface: "web",
  platform: "win32",
  userAgent: "TestAgent/1.0",
  time: "2026-12-25T00:00:00.000Z",
};

const error = new Error(`${"a".repeat(5992)}😀tail`);
const report = buildErrorReport(error, environment);

assert.match(report, /\[truncated\]/, "the long error should be marked as truncated");
assert.match(report, /^Error: a/);
assert.doesNotMatch(
  report,
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/,
  "the truncated report must not contain an unpaired surrogate",
);
