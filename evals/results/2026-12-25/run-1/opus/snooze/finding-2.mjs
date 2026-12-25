import assert from "node:assert/strict";
process.env.TZ = "America/New_York";
const { resolveSnoozePreset } = await import("./module.ts");

// Clocks jump 02:00 -> 03:00 on 2027-03-14, so 02:30 does not exist that day.
const now = new Date("2027-03-13T17:00:00.000Z"); // Saturday 12:00 EST
assert.equal(resolveSnoozePreset({ kind: "at", day: "tomorrow", time: "02:30" }, now), null);
