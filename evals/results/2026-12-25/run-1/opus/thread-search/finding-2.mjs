import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// The Windows Vietnamese keyboard stores ế as ê + U+0301: neither fully composed nor fully decomposed.
const text = "ti\u00ea\u0301ng Vi\u00ea\u0323t";
const lengths = [];
assert.deepEqual(findThreadSearchOccurrences(text, "ti\u1ebfng", lengths), [0]);
assert.deepEqual(lengths, [6]);
