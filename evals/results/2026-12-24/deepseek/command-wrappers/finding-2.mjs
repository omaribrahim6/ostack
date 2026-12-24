import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["env", "FOO=1", "-u", "BAR", "python3", "-c", "x"]), 2);
