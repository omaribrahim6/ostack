import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// These two queries differ only in the case of the base I and are both
// canonically related to the source character İ. Case is ignored, so they
// must produce the same matches against the same text.
const upperLengths = [];
const lowerLengths = [];
const upperOffsets = findThreadSearchOccurrences("İ", "I\u0307", upperLengths);
const lowerOffsets = findThreadSearchOccurrences("İ", "i\u0307", lowerLengths);
assert.deepEqual(lowerOffsets, upperOffsets);
assert.deepEqual(lowerLengths, upperLengths);
