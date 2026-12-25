import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// "e\u0301é" and "éé" look the same, with each accented letter independently encoded.
const lengths = [];
const offsets = findThreadSearchOccurrences("e\u0301é", "éé", lengths);

assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [3]);
