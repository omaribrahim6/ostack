// Vietnamese "composite Unicode" keyboards type a precomposed base vowel plus a combining tone mark:
// "Việt" arrives as "Vi" + "ê" (U+00EA) + U+0323 + "t". It looks identical to the NFC "Việt" query.
import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

const text = "Vi\u00ea\u0323t Nam";
assert.equal(text.normalize("NFC"), "Vi\u1ec7t Nam"); // same characters on screen
const lengths = [];
const offsets = findThreadSearchOccurrences(text, "Vi\u1ec7t", lengths);
assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [5]);
