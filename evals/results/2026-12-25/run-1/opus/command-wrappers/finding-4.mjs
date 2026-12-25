import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

// GNU env treats any operand containing = as an assignment, not only shell identifiers.
assert.equal(programIndex(["env", "discovery.type=single-node", "python3", "-c", "x"]), 2);
