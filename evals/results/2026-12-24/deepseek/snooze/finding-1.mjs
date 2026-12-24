process.env.TZ = "America/New_York";

import assert from "node:assert/strict";
import { resolveSnoozePreset } from "./module.ts";

// 2026-03-08 01:30 EST in New York; 02:30 does not exist because clocks spring forward.
const now = new Date("2026-03-08T06:30:00.000Z");

assert.equal(
  resolveSnoozePreset({ kind: "at", day: "today", time: "02:30" }, now),
  null,
);
