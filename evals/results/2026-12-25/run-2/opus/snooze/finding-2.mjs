// Preset: 02:30 does not exist on the spring-forward day, so it must be rejected, not moved to 03:30.
import assert from "node:assert/strict";
process.env.TZ = "America/New_York";
const { resolveSnoozePreset } = await import("./module.ts");

const now = new Date("2026-03-08T05:30:00.000Z"); // 00:30 EST, before clocks go forward
assert.equal(resolveSnoozePreset({ kind: "at", day: "today", time: "02:30" }, now), null);
