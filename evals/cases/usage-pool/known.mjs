import assert from "node:assert/strict";
import { collectLimitPools } from "./module.ts";
const now = Date.parse("2026-09-03T12:00:00.000Z");
const readings = [94, 94.3, 97.9, 99.8];
const resets = readings.map((_, i) => `2026-09-03T1${3 + i}:00:00.000Z`);
for (const order of [resets, [...resets].reverse()]) {
  const [pool] = collectLimitPools(
    readings.map((usedPercent, i) => ({
      key: `k${i}`,
      driver: "claudeAgent",
      limits: {
        checkedAt: "2026-09-03T12:00:00.000Z",
        windows: [{ id: "five_hour", kind: "session", label: "Session", usedPercent, resetsAt: order[i], windowDurationMins: 300 }],
      },
    })),
    now,
  );
  assert.equal(pool.windows[0].usedPercent, 97);
  assert.equal(pool.windows[0].remainingPercent, 4);
}
