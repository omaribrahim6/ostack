import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

const lengths = [];
const offsets = findThreadSearchOccurrences("\u1f71", "\u03ac", lengths);

assert.deepEqual(offsets, [0]);
assert.deepEqual(lengths, [1]);
