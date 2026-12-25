import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

const lengths = [];
const offsets = findThreadSearchOccurrences("a\u0301\u0323", "\u1ea1\u0301", lengths);

assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [3]);
