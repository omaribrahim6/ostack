import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["sudo", "-eu", "bob", "python3", "-c", "x"]), 3);
