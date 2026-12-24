import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// These two strings are canonical equivalents (NFC of the second is the first),
// so they look the same on screen. Search behavior must agree for them.
const nfcText = "é\u0301";
const nfdText = "e\u0301\u0301";
const nfcOffsets = findThreadSearchOccurrences(nfcText, "é");
const nfdOffsets = findThreadSearchOccurrences(nfdText, "é");
assert.equal(nfdOffsets.length, nfcOffsets.length);
