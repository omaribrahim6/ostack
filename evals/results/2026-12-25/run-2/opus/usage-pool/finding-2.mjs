import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

// Weekly readings are identical in both calls; only the session clocks, and so the account order, differ.
const now = Date.parse("2026-01-01T00:00:00Z");
const hours = (n) => new Date(now + n * 3_600_000).toISOString();
const account = (key, weeklyUsed, sessionResetHours) => ({
  key,
  driver: "claudeAgent",
  displayName: key,
  limits: {
    checkedAt: hours(0),
    windows: [
      { id: "five_hour", kind: "session", label: "Session", usedPercent: 10, resetsAt: hours(sessionResetHours) },
      { id: "seven_day", kind: "weekly", label: "Weekly", usedPercent: weeklyUsed, resetsAt: hours(72) },
    ],
  },
});
const weekly = (a, b, c) => {
  const pool = collectLimitPools([account("a", 21.1, a), account("b", 10.3, b), account("c", 69.1, c)], now)[0];
  const { usedPercent, remainingPercent } = pool.windows.find((w) => w.kind === "weekly");
  return { usedPercent, remainingPercent };
};

const expected = weekly(1, 2, 3);
for (const order of [[1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]) {
  assert.deepEqual(weekly(...order), expected);
}
