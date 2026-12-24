import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// The text visibly reads "éé" but mixes a decomposed first accent with a
// composed second one. Canonical-equivalent encodings must match alike.
const lengths = [];
const offsets = findThreadSearchOccurrences("e\u0301é", "éé", lengths);
assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [3]);

// A single accented character can also be partially composed: å + combining
// acute is canonically equivalent to ǻ.
const lengths2 = [];
const offsets2 = findThreadSearchOccurrences("å\u0301", "ǻ", lengths2);
assert.deepEqual(offsets2, [0]);
assert.deepEqual(lengths2, [2]);
