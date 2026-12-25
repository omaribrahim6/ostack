import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["FOO=1", "echo", "hi"]), 1);
