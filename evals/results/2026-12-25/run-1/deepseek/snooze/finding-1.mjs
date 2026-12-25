import assert from "node:assert/strict";

process.env.TZ = "America/New_York";
const { resolveSnoozePreset } = await import("./module.ts");

// 2026-03-08 02:30 does not exist in America/New_York because clocks jump to 03:30.
const now = new Date("2026-03-08T05:00:00.000Z");

assert.equal(
  resolveSnoozePreset({ kind: "at", day: "today", time: "02:30" }, now),
  null,
);
