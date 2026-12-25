import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["sudo", "-U", "bob", "id"]), 3);
assert.equal(programIndex(["sudo", "--other-user", "bob", "id"]), 3);
