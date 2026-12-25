import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["FOO+=bar", "echo", "hi"]), 1);
