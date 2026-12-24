// Preset at a local time that does not exist (spring-forward gap) must be rejected.
process.env.TZ = "America/New_York";
import assert from "node:assert/strict";
import { resolveSnoozePreset } from "./module.ts";

// 2026-03-08: clocks jump 02:00 -> 03:00 in New York. now = 00:00 EST.
const now = new Date("2026-03-08T05:00:00Z");
const got = resolveSnoozePreset({ kind: "at", day: "today", time: "02:30" }, now);
assert.equal(got, null, `02:30 does not exist that day, but preset resolved to ${got}`);
