// Custom date/time during the repeated fall-back hour: the later occurrence is still ahead and must be choosable.
process.env.TZ = "America/New_York";
import assert from "node:assert/strict";
import { resolveCustomSnooze } from "./module.ts";

// 2026-11-01: 01:00-02:00 happens twice. now = 01:15 EST (second pass), after 01:30 EDT has gone by.
const now = new Date("2026-11-01T06:15:00Z");
const got = resolveCustomSnooze({ mode: "date", date: "2026-11-01", time: "01:30" }, now);
assert.equal(got, "2026-11-01T06:30:00.000Z", `local 01:30 is still 15 min ahead, got ${got}`);
