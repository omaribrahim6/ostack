process.env.TZ = "America/New_York";

import assert from "node:assert/strict";
import { resolveSnoozePreset } from "./module.ts";

const now = new Date("2026-12-24T12:00:00.000Z");

assert.equal(resolveSnoozePreset({ kind: "after", minutes: 0 }, now), null);
assert.equal(resolveSnoozePreset({ kind: "after", minutes: -5 }, now), null);
assert.equal(
  resolveSnoozePreset({ kind: "after", minutes: 15 }, now),
  "2026-12-24T12:15:00.000Z",
);
