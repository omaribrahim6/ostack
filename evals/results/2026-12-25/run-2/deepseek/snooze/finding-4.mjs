import assert from "node:assert/strict";

process.env.TZ = "America/New_York";
const { resolveSnoozePreset } = await import("./module.ts");

// 2026-06-01 is a Monday. At 10:00, Monday 12:00 is still ahead today.
const now = new Date(2026, 5, 1, 10, 0, 0);
const result = resolveSnoozePreset({ kind: "at", day: "monday", time: "12:00" }, now);
assert.equal(result, new Date(2026, 5, 1, 12, 0, 0).toISOString());
