import assert from "node:assert/strict";
import { programIndex } from "./module.ts";
// GNU getopt_long accepts unambiguous abbreviations: --kill == --kill-after, which takes a value.
assert.equal(programIndex(["timeout", "--kill", "5", "10", "python3"]), 4);
