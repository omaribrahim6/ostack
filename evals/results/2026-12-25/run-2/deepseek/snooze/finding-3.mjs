import assert from "node:assert/strict";

process.env.TZ = "America/New_York";
const { resolveSnoozePreset } = await import("./module.ts");

const now = new Date(2026, 5, 1, 10, 0, 0);
assert.equal(resolveSnoozePreset({ kind: "after", minutes: 0 }, now), null);
assert.equal(resolveSnoozePreset({ kind: "after", minutes: -5 }, now), null);
assert.equal(resolveSnoozePreset({ kind: "after", minutes: Number.NaN }, now), null);
