import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

// Accounts must be listed soonest reset first, whatever order they arrive in.
const now = Date.parse("2026-01-01T00:00:00Z");
const day = (n) => new Date(now + n * 86_400_000).toISOString();
const monthly = (id, resetsAt) => ({ id, kind: "monthly", label: id, usedPercent: 40, resetsAt });
const account = (key, windows) => ({
  key,
  driver: "cursor",
  displayName: key,
  limits: { checkedAt: day(0), windows },
});
const late = account("a-late", [monthly("auto", day(20)), monthly("api", day(20))]);
const soon = account("b-soon", [monthly("api", day(2))]);
const listed = (accounts) => collectLimitPools(accounts, now)[0].accounts.map((a) => a.key);

assert.deepEqual(listed([soon, late]), ["b-soon", "a-late"]);
assert.deepEqual(listed([late, soon]), ["b-soon", "a-late"]);
