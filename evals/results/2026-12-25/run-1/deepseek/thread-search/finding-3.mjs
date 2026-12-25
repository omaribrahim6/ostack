import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// Case is ignored: "İ" and its lowercase canonical form "i\u0307" must match.
const lengths = [];
const offsets = findThreadSearchOccurrences("İ", "i\u0307", lengths);

assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [1]);
