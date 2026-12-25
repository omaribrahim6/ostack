import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["env", "A.B=1", "echo", "hi"]), 2);
