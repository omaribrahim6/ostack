import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";

const now = Date.parse("2026-12-25T00:00:00Z");

function account(key, displayName, windowId, usedPercent, resetOffsetMs) {
  return {
    key,
    driver: "claudeAgent",
    displayName,
    plan: "Pro",
    limits: {
      checkedAt: "2026-12-25T00:00:00Z",
      windows: [
        {
          id: windowId,
          kind: "session",
          label: "Session",
          usedPercent,
          resetsAt: new Date(now + resetOffsetMs).toISOString(),
        },
      ],
    },
  };
}

const later = account("later", "Alpha", "slot-a", 10, 5 * 60 * 60 * 1000);
const sooner = account("sooner", "Beta", "slot-b", 20, 1 * 60 * 60 * 1000);

const pools = collectLimitPools([later, sooner], now);
assert.deepEqual(
  pools[0].accounts.map((entry) => entry.key),
  ["sooner", "later"],
);
