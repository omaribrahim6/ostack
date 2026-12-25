import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-01-01T00:00:00Z");
const iso = (ms) => new Date(now + ms).toISOString();
const H = 3_600_000;

const account = (key, windowOrder, resetA, resetB, usedA) => ({
  key,
  driver: "claudeAgent",
  displayName: key,
  plan: "Pro",
  limits: {
    checkedAt: iso(-60_000),
    windows: windowOrder.map((id) => ({
      id,
      kind: "weekly",
      label: id,
      usedPercent: id === "a" ? usedA : 50,
      resetsAt: iso((id === "a" ? resetA : resetB) * H),
      windowDurationMins: 10080,
    })),
  },
});

const a = account("a", ["a", "b"], 1, 3, 40.1);
const b = account("b", ["b", "a"], 2, 1, 59.8);
const c = account("c", ["a", "b"], 3, 2, 69.6);

function poolAUsed(accounts) {
  const pools = collectLimitPools(accounts, now);
  const pool = pools
    .flatMap((p) => p.windows)
    .find((w) => w.kind === "weekly" && w.id === "a");
  assert.ok(pool, "weekly pool a must exist");
  return { used: pool.usedPercent, remaining: pool.remainingPercent };
}

const first = poolAUsed([a, b, c]);
const second = poolAUsed([b, a, c]);

assert.deepEqual(
  first,
  second,
  "the same readings must show the same percentages regardless of account order",
);
