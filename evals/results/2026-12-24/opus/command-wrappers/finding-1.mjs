import assert from "node:assert/strict";
import { programIndex } from "./module.ts";
// A leading variable assignment must be skipped: the program is python3 / the program behind sudo.
assert.equal(programIndex(["FOO=1", "python3", "-c", "x"]), 1);
assert.equal(programIndex(["LANG=C", "sudo", "-u", "bob", "python3"]), 4);
