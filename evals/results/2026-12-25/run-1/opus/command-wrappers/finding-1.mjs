import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

// Leading assignments are skipped: bash runs python3 here.
assert.equal(programIndex(["FOO=1", "python3", "-c", "x"]), 1);
