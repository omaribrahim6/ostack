// Custom date: 01:30 happens twice on the fall-back day. At the first 01:45, the second 01:30 is still ahead.
import assert from "node:assert/strict";
process.env.TZ = "America/New_York";
const { resolveCustomSnooze } = await import("./module.ts");

const now = new Date("2026-11-01T05:45:00.000Z"); // 01:45 EDT, before clocks go back
assert.equal(
  resolveCustomSnooze({ mode: "date", date: "2026-11-01", time: "01:30" }, now),
  "2026-11-01T06:30:00.000Z", // 01:30 EST, 45 minutes from now
);
