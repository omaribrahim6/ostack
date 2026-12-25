import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

// GNU long options may be abbreviated: --sig KILL is --signal KILL.
assert.equal(programIndex(["timeout", "--sig", "KILL", "5", "python3", "-c", "x"]), 4);
