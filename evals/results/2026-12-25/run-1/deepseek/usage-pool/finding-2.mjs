import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-01-01T00:00:00Z");
const iso = (ms) => new Date(now + ms).toISOString();
const H = 3_600_000;

const account = (key, sessionResetHours, weeklyResetHours) => ({
  key,
  driver: "claudeAgent",
  displayName: key,
  plan: "Pro",
  limits: {
    checkedAt: iso(-60_000),
    windows: [
      {
        id: "five_hour",
        kind: "session",
        label: "5h",
        usedPercent: 10,
        resetsAt: iso(sessionResetHours * H),
        windowDurationMins: 300,
      },
      {
        id: "seven_day",
        kind: "weekly",
        label: "7d",
        usedPercent: 10,
        resetsAt: iso(weeklyResetHours * H),
        windowDurationMins: 10080,
      },
    ],
  },
});

const a = account("a", 5, 1);
const b = account("b", 2, 24);

const pools = collectLimitPools([a, b], now);
assert.deepEqual(
  pools[0].accounts.map((x) => x.key),
  ["a", "b"],
  "accounts must be listed by their soonest reset (a resets in 1h, b in 2h)",
);
