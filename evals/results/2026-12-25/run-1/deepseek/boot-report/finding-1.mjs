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
  new Error("Pairing failed for https://pair.internal.example/session?pairing-token-secret"),
  environment,
);
const details = report.slice(0, report.indexOf("\n\nVersion: "));

assert.doesNotMatch(details, /pair\.internal\.example/, "the host should be removed");
assert.doesNotMatch(details, /pairing-token-secret/, "a query string without '=' should also be removed");
