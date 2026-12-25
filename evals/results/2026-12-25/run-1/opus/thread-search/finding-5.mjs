import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// Query ends in İ (U+0130); the text stores it as I + U+0307, so the match is 5 code units, not 4.
const lengths = [];
assert.deepEqual(findThreadSearchOccurrences("VALI\u0307", "VAL\u0130", lengths), [0]);
assert.deepEqual(lengths, [5]);
