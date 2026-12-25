import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { buildErrorReport } from "./module.ts";

const environment = {
  version: "1.2.3",
  channel: "stable",
  surface: "web",
  platform: "win32",
  userAgent: "TestAgent/1.0",
  time: "2026-12-25T00:00:00.000Z",
};

const crossRealmError = runInNewContext(
  'new Error("startup failed", { cause: new Error("root cause") })',
);
const report = buildErrorReport(crossRealmError, environment);
const details = report.slice(0, report.indexOf("\n\nVersion: "));

assert.match(details, /startup failed/, "a cross-realm error should list its message");
assert.match(details, /root cause/, "a cross-realm error should list its cause");
