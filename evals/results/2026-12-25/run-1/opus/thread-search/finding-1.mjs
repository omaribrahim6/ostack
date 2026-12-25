import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// Text mixing encodings: first é is one code point, second is e + U+0301 (typed text joined to pasted text).
const text = "my r\u00e9sume\u0301 here";
const lengths = [];
assert.deepEqual(findThreadSearchOccurrences(text, "r\u00e9sum\u00e9", lengths), [3]);
assert.deepEqual(lengths, [7]);
