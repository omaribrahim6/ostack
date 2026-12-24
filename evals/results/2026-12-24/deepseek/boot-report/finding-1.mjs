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

const reportFromQuery = buildErrorReport(
  "Pairing failed at https://build.internal/start?pairingsecret",
  environment,
);
assert.ok(
  !reportFromQuery.includes("pairingsecret"),
  "query string without '=' must be stripped from the error report",
);

const reportFromHash = buildErrorReport(
  "Pairing failed at https://build.internal/start#sessionsecret",
  environment,
);
assert.ok(
  !reportFromHash.includes("sessionsecret"),
  "hash without '=' must be stripped from the error report",
);
