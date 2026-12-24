// Preset during the repeated fall-back hour: "today 01:30" is still ahead and must be offered.
process.env.TZ = "America/New_York";
import assert from "node:assert/strict";
import { resolveSnoozePreset } from "./module.ts";

const now = new Date("2026-11-01T06:15:00Z"); // 01:15 EST, second pass
const got = resolveSnoozePreset({ kind: "at", day: "today", time: "01:30" }, now);
assert.equal(got, "2026-11-01T06:30:00.000Z", `local 01:30 is still 15 min ahead, got ${got}`);
