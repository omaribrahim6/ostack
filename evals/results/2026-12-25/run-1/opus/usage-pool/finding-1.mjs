// The same readings must show the same percentages, however the accounts are ordered.
import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-01-01T00:00:00Z");
const window = (id, usedPercent, days) => ({
  id,
  kind: "monthly",
  label: id,
  usedPercent,
  resetsAt: new Date(now + days * 86_400_000).toISOString(),
});
const account = (key, ...windows) => ({
  key,
  driver: "cursor",
  limits: { checkedAt: new Date(now).toISOString(), windows },
});
const percentages = (accounts) => {
  const api = collectLimitPools(accounts, now)[0].windows.find((w) => w.id === "api");
  return { used: api.usedPercent, remaining: api.remainingPercent };
};

// Identical accounts, passed in a different order.
const a = account("a", window("auto", 10, 5), window("api", 37.9, 20));
const b = account("b", window("api", 55.3, 2));
const c = account("c", window("api", 34.3, 3));
assert.deepEqual(percentages([a, b, c]), percentages([b, c, a]));

// Identical usage, listed in a different order because one account resets sooner.
const only = (aDays) => [
  account("a", window("api", 37.9, aDays)),
  account("b", window("api", 55.3, 2)),
  account("c", window("api", 34.3, 3)),
];
assert.deepEqual(percentages(only(1)), percentages(only(20)));
