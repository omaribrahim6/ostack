import assert from "node:assert/strict";

process.env.TZ = "America/New_York";
const { resolveCustomSnooze } = await import("./module.ts");

// 01:30 happens twice on 2026-11-01. At 01:15 EST (the second pass), 01:30 EST is still ahead.
const now = new Date(Date.UTC(2026, 10, 1, 6, 15, 0));
const result = resolveCustomSnooze(
  { mode: "date", date: "2026-11-01", time: "01:30" },
  now,
);
assert.equal(result, new Date(Date.UTC(2026, 10, 1, 6, 30, 0)).toISOString());
