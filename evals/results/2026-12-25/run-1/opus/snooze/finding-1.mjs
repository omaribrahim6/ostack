import assert from "node:assert/strict";
process.env.TZ = "America/New_York";
const { resolveCustomSnooze } = await import("./module.ts");

// Clocks go back 2027-11-07 at 02:00 EDT, so 01:30 happens at 05:30Z and again at 06:30Z.
// It is 01:45 EDT (the first pass): the second 01:30 is still 45 minutes ahead.
const now = new Date("2027-11-07T05:45:00.000Z");
assert.equal(
  resolveCustomSnooze({ mode: "date", date: "2027-11-07", time: "01:30" }, now),
  "2027-11-07T06:30:00.000Z",
);
