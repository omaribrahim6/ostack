import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["env", "-S", " ", "python3", "-c", "x"]), 3);
assert.equal(programIndex(["env", "-iS", " ", "python3", "-c", "x"]), 3);
assert.equal(programIndex(["env", "--split-string", " ", "python3", "-c", "x"]), 3);
