import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["sudo", "-U", "bob", "python3", "-c", "x"]), 3);
assert.equal(programIndex(["sudo", "--other-user", "bob", "python3", "-c", "x"]), 3);
assert.equal(programIndex(["sudo", "-lAU", "bob", "python3"]), 3);
