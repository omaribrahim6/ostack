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

const report = buildErrorReport(
  new Error("Download failed for //files.internal.example/assets/app.js?token=secret123"),
  environment,
);
const details = report.slice(0, report.indexOf("\n\nVersion: "));

assert.doesNotMatch(details, /files\.internal\.example/, "a protocol-relative URL host should be removed");
assert.doesNotMatch(details, /secret123/, "the query string should be removed");
