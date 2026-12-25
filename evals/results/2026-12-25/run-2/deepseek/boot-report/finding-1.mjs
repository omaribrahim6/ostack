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

const queryReport = buildErrorReport(
  new Error("Request failed: https://internal.example.test/app?pairingToken"),
  environment,
);
assert.doesNotMatch(queryReport, /internal\.example\.test/, "host must be stripped");
assert.doesNotMatch(queryReport, /pairingToken/, "query string must be stripped");

const hashReport = buildErrorReport(
  new Error("Request failed: https://internal.example.test/app#pairingToken"),
  environment,
);
assert.doesNotMatch(hashReport, /internal\.example\.test/, "host must be stripped");
assert.doesNotMatch(hashReport, /pairingToken/, "hash token must be stripped");
