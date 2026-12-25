// Preset: "today 01:30" at the first 01:45 of the fall-back day must offer the second 01:30.
import assert from "node:assert/strict";
process.env.TZ = "America/New_York";
const { resolveSnoozePreset } = await import("./module.ts");

const now = new Date("2026-11-01T05:45:00.000Z"); // 01:45 EDT, before clocks go back
assert.equal(
  resolveSnoozePreset({ kind: "at", day: "today", time: "01:30" }, now),
  "2026-11-01T06:30:00.000Z", // 01:30 EST, 45 minutes from now
);
