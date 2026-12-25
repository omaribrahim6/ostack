// Enough of vitest's API to run four of T3 Code's own test files with `node --test`.
import assert from "node:assert/strict";
export { describe, it, test } from "node:test";

export const expect = (value) => ({
  toBe: (other) => assert.ok(Object.is(value, other), `${JSON.stringify(value)} is not ${JSON.stringify(other)}`),
  toEqual: (other) => assert.deepEqual(value, other),
  toBeNull: () => assert.equal(value, null),
  toBeUndefined: () => assert.equal(value, undefined),
  toContain: (part) => assert.ok(value.includes(part)),
  not: { toContain: (part) => assert.ok(!value.includes(part)) },
  toBeGreaterThan: (other) => assert.ok(value > other),
  toBeLessThan: (other) => assert.ok(value < other),
});
