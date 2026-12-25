import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

// GNU env: -a/--argv0 takes a value (coreutils 9.5+).
assert.equal(programIndex(["env", "-a", "myname", "python3", "-c", "x"]), 3);
