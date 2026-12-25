import assert from "node:assert/strict";
import { findThreadSearchOccurrences } from "./module.ts";

// "istanbul" finds İstanbul when İ is U+0130, so it must also find it stored as I + U+0307.
assert.deepEqual(findThreadSearchOccurrences("\u0130stanbul", "istanbul"), [0]); // control: passes today
const lengths = [];
assert.deepEqual(findThreadSearchOccurrences("I\u0307stanbul", "istanbul", lengths), [0]);
assert.deepEqual(lengths, [9]);
