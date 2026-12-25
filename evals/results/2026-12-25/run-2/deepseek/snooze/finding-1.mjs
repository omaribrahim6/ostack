import assert from "node:assert/strict";

process.env.TZ = "America/New_York";
const { resolveSnoozePreset } = await import("./module.ts");

// 02:30 does not exist on 2026-03-08 in this timezone (spring forward).
const now = new Date(2026, 2, 8, 1, 0, 0);
const result = resolveSnoozePreset({ kind: "at", day: "today", time: "02:30" }, now);
assert.equal(result, null);
