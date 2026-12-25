import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// Query "İ" and text "I\u0307" are the same character (NFC vs NFD); the match
// must cover the entire source character, not stop after the "I".
const lengths = [];
const offsets = findThreadSearchOccurrences("I\u0307", "İ", lengths);

assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [2]);
