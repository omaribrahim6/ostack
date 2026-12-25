import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// Query পড় (U+09DC) inside পড়া. The same word must match in both encodings of ড়.
const query = "\u09aa\u09dc";
assert.deepEqual(findThreadSearchOccurrences("\u09aa\u09dc\u09be", query), [0]); // control: passes today
const lengths = [];
assert.deepEqual(findThreadSearchOccurrences("\u09aa\u09a1\u09bc\u09be", query, lengths), [0]);
assert.deepEqual(lengths, [3]);
