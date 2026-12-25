import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["env", "--uns", "FOO", "echo", "hi"]), 3);
