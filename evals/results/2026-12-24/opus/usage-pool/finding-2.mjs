import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

// Two accounts sharing one weekly window, at 50% and 51%.
const now = Date.parse("2026-12-24T12:00:00Z");
const acct = (key, used) => ({
  key, driver: "claudeAgent",
  limits: {
    checkedAt: new Date(now).toISOString(),
    windows: [{ id: "seven_day", kind: "weekly", label: "Weekly", usedPercent: used }],
  },
});
const [pool] = collectLimitPools([acct("a", 50), acct("b", 51)], now);
const [bar] = pool.windows;
console.log(bar.usedPercent, bar.remainingPercent);
assert.equal(bar.usedPercent + bar.remainingPercent, 100,
  "one bar: used and remaining must add up to 100");
