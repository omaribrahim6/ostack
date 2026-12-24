// "ǰ" (U+01F0) has no precomposed capital; its uppercase is "J" + U+030C ("ǰ".toUpperCase()).
// Searching the uppercase form must still find the lowercase letter, since case is ignored.
import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

const query = "\u01f0".toUpperCase();
assert.equal(query, "J\u030c");
const lengths = [];
assert.deepEqual(findThreadSearchOccurrences("\u01f0", query, lengths), [0]);
assert.deepEqual(lengths, [1]);
