import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// I + combining dot above is the NFD form of İ. A match of İ must cover both
// source code units and report that source length.
const lengths = [];
const offsets = findThreadSearchOccurrences("I\u0307", "İ", lengths);
assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [2]);
