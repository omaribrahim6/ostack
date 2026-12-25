import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-01-01T00:00:00Z");
const iso = (ms) => new Date(now + ms).toISOString();
const H = 3_600_000;

const account = (key, usedPercent, resetHours) => ({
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
        usedPercent,
        resetsAt: iso(resetHours * H),
        windowDurationMins: 300,
      },
    ],
  },
});

const pools = collectLimitPools(
  [account("a", 33, 2), account("b", 34, 1)],
  now,
);
const session = pools[0].windows.find((w) => w.id === "five_hour");
assert.equal(session.usedPercent, 34);
assert.equal(
  session.remainingPercent,
  100 - session.usedPercent,
  "remainingPercent must complement the rounded usedPercent for one bar",
);
