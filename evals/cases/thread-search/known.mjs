import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";
const lengths = [];
assert.deepEqual(findThreadSearchOccurrences("x é e\u0301 ê\u0301", "é é ế", lengths), [2]);
assert.deepEqual(lengths, [7]);
