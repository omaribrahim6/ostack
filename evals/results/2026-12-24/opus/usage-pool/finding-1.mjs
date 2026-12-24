import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

// Two accounts that each report a session window, but with different window ids.
const now = Date.parse("2026-12-24T12:00:00Z");
const acct = (key, id, hours) => ({
  key, driver: "gemini", displayName: key,
  limits: {
    checkedAt: new Date(now).toISOString(),
    windows: [{ id, kind: "session", label: "Session", usedPercent: 10,
      resetsAt: new Date(now + hours * 3600_000).toISOString(), windowDurationMins: 300 }],
  },
});
const late = acct("a-late", "pro_session", 10);   // resets in 10h
const soon = acct("b-soon", "flash_session", 1);  // resets in 1h

for (const input of [[late, soon], [soon, late]]) {
  const [pool] = collectLimitPools(input, now);
  assert.deepEqual(pool.accounts.map((a) => a.key), ["b-soon", "a-late"],
    "account resetting soonest must be listed first regardless of input order");
}

// Same root cause also changes pooled percentages: the account order drives the
// floating-point summation order, so identical readings round differently.
const acct3 = (key, sid, hours, weekly) => ({
  key, driver: "gemini", displayName: key,
  limits: {
    checkedAt: new Date(now).toISOString(),
    windows: [
      { id: sid, kind: "session", label: "Session", usedPercent: 1,
        resetsAt: new Date(now + hours * 3600_000).toISOString() },
      { id: "w", kind: "weekly", label: "Weekly", usedPercent: weekly },
    ],
  },
});
const A = acct3("a", "x", 1, 78.3), B = acct3("b", "y", 2, 85.1), C = acct3("c", "y", 3, 12.1);
const weekly = (input) => collectLimitPools(input, now)[0].windows.find((w) => w.kind === "weekly");
assert.equal(weekly([B, C, A]).usedPercent, weekly([A, B, C]).usedPercent,
  "same readings must give the same percentage regardless of input order");
