// Accounts must be listed soonest reset first, whichever account is passed in first.
import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-01-01T00:00:00Z");
const window = (id, days) => ({
  id,
  kind: "monthly",
  label: id,
  usedPercent: 50,
  resetsAt: new Date(now + days * 86_400_000).toISOString(),
});
const account = (key, ...windows) => ({
  key,
  driver: "cursor",
  limits: { checkedAt: new Date(now).toISOString(), windows },
});

// "api" is the only window both accounts share. "soon" resets before every window of "late".
const late = account("late", window("auto", 20), window("api", 10));
const soon = account("soon", window("api", 2));
const order = (accounts) => collectLimitPools(accounts, now)[0].accounts.map((x) => x.key);

assert.deepEqual(order([soon, late]), ["soon", "late"]);
assert.deepEqual(order([late, soon]), ["soon", "late"]);
