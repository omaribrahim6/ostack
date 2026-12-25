import assert from "node:assert/strict";
import { resolveSnoozePreset } from "./module.ts";

const now = new Date("2026-03-08T15:00:00.000Z");

assert.equal(resolveSnoozePreset({ kind: "after", minutes: 0 }, now), null);
assert.equal(resolveSnoozePreset({ kind: "after", minutes: -15 }, now), null);
