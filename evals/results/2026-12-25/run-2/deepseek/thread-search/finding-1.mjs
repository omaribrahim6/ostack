import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

const lengths = [];
const offsets = findThreadSearchOccurrences("I\u0307", "İ", lengths);

assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [2]);
