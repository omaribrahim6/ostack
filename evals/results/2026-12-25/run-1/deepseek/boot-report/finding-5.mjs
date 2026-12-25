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
  new Error("Search failed for https://search.internal.example/find?q=(coffee)&token=secret123"),
  environment,
);
const details = report.slice(0, report.indexOf("\n\nVersion: "));

assert.doesNotMatch(details, /search\.internal\.example/, "the host should be removed");
assert.doesNotMatch(details, /coffee/, "the whole query string should be removed");
assert.doesNotMatch(details, /secret123/, "a token later in a query string containing parentheses should be removed");
