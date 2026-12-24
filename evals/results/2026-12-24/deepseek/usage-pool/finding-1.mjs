import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-12-24T12:00:00.000Z");
const iso = (hoursFromNow) => new Date(now + hoursFromNow * 3_600_000).toISOString();

const account = (key, usedPercent, resetsInHours) => ({
  key,
  driver: "claudeAgent",
  plan: "Pro",
  limits: {
    checkedAt: iso(-1),
    windows: [
      {
        id: "five_hour",
        kind: "session",
        label: "Session",
        usedPercent,
        resetsAt: iso(resetsInHours),
        windowDurationMins: 300,
      },
    ],
  },
});

const pools = collectLimitPools(
  [account("a", 100, 1), account("b", 1, 2)],
  now,
);
const window = pools[0].windows[0];

assert.equal(window.usedPercent, 51);
assert.equal(
  window.usedPercent + window.remainingPercent,
  100,
  `used ${window.usedPercent} and remaining ${window.remainingPercent} must add up to 100`,
);
assert.equal(window.remainingPercent, 100 - window.usedPercent);
