import assert from "node:assert/strict";
process.env.TZ = "America/Toronto";
const { resolveCustomSnooze, resolveSnoozePreset } = await import("./module.ts");
const now = new Date("2027-11-07T01:15:00-05:00");
const wake = "2027-11-07T06:30:00.000Z";
assert.equal(resolveCustomSnooze({ mode: "date", date: "2027-11-07", time: "01:30" }, now), wake);
assert.equal(resolveSnoozePreset({ kind: "at", day: "today", time: "01:30" }, now), wake);
