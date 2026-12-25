import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// Bengali ড় is U+09DC or U+09A1 U+09BC. NFC never yields U+09DC, so a two-code-point query misses it in text.
const text = "\u09ac\u09be\u09dc\u09bf"; // বাড়ি
const lengths = [];
assert.deepEqual(findThreadSearchOccurrences(text, "\u09ac\u09be\u09a1\u09bc\u09bf", lengths), [0]);
assert.deepEqual(lengths, [4]);
