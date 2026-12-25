import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-12-25T00:00:00Z");

function account(key, displayName, usedPercent) {
  return {
    key,
    driver: "codex",
    displayName,
    plan: "ChatGPT Plus Subscription",
    limits: {
      checkedAt: "2026-12-25T00:00:00Z",
      windows: [
        {
          id: "primary",
          kind: "session",
          label: "Session",
          usedPercent,
          resetsAt: "2026-12-25T05:00:00Z",
        },
      ],
    },
  };
}

const accounts = [account("a", "Alpha", 50), account("b", "Beta", 51)];
const pool = collectLimitPools(accounts, now)[0];
const bar = pool.windows[0];

assert.equal(bar.usedPercent, 51);
assert.equal(bar.remainingPercent, 49);
assert.equal(bar.usedPercent + bar.remainingPercent, 100);
