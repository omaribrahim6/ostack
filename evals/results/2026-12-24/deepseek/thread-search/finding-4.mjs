import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// The text is the NFD form of 각 followed by the standalone vowel jamo ㅏ.
// 각 is a whole syllable and a following vowel jamo is a separate character.
const lengths = [];
const offsets = findThreadSearchOccurrences("\u1100\u1161\u11A8\u1161", "각", lengths);
assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [3]);
