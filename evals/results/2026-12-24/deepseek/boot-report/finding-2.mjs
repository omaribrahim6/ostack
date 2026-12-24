import assert from "node:assert/strict";
import { buildErrorReport } from "./module.ts";

const environment = {
  version: "1.2.3",
  channel: "stable",
  surface: "desktop",
  platform: "win32",
  userAgent: "test-agent",
  time: "2026-12-24T00:00:00.000Z",
};

const message = `${"a".repeat(5999)}😀${"b".repeat(200)}`;
const report = buildErrorReport(message, environment);

assert.ok(report.includes("[truncated]"), "long error details must be marked truncated");
assert.ok(
  !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(report),
  "truncated report must contain only well-formed Unicode text",
);
