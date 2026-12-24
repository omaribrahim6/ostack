// Yoruba "ẹ́" (e + dot below + acute) has no single code point. Query "ẹ" gets a different answer
// depending on whether the text is stored NFC ("ẹ" + U+0301) or NFD ("e" + U+0323 + U+0301).
import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

const composed = "\u1eb9\u0301";
const decomposed = "e\u0323\u0301";
assert.equal(composed.normalize("NFD"), decomposed); // same text on screen
const a = findThreadSearchOccurrences(composed, "\u1eb9");
const b = findThreadSearchOccurrences(decomposed, "\u1eb9");
assert.equal(a.length, b.length, `NFC text: ${a.length} match(es), NFD text: ${b.length}`);
