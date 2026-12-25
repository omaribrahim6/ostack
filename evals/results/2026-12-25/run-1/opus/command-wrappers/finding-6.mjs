import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

// sudo: -U/--other-user takes a value, so bob is not the program.
assert.equal(programIndex(["sudo", "-l", "-U", "bob", "python3"]), 4);
