import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-12-24T12:00:00.000Z");
const iso = (hoursFromNow) => new Date(now + hoursFromNow * 3_600_000).toISOString();

const account = (key, displayName, id, usedPercent, resetsInHours) => ({
  key,
  driver: "claudeAgent",
  displayName,
  limits: {
    checkedAt: iso(-1),
    windows: [
      {
        id,
        kind: "session",
        label: "Session",
        usedPercent,
        resetsAt: iso(resetsInHours),
        windowDurationMins: 300,
      },
    ],
  },
});

const a = account("a", "c", "shared", 63.1, 1);
const b = account("b", "b", "shared", 86.6, 2);
const c = account("c", "a", "shared", 64.8, 3);
const d = account("d", "d", "other", 50, 0.5);

const first = collectLimitPools([a, b, c, d], now);
const second = collectLimitPools([d, a, b, c], now);

assert.deepEqual(
  first[0].accounts.map((member) => member.key),
  ["d", "a", "b", "c"],
  "accounts must be listed soonest reset first",
);
assert.deepEqual(
  second[0].accounts.map((member) => member.key),
  ["d", "a", "b", "c"],
  "accounts must be listed soonest reset first regardless of input order",
);

const percentages = (pools) =>
  Object.fromEntries(
    pools[0].windows.map((window) => [
      window.id,
      { usedPercent: window.usedPercent, remainingPercent: window.remainingPercent },
    ]),
  );

assert.deepEqual(
  percentages(first),
  percentages(second),
  "the same readings must show the same percentages however accounts are ordered",
);
