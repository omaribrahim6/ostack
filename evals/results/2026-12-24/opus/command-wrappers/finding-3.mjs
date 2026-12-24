import assert from "node:assert/strict";
import { programIndex } from "./module.ts";
// sudo's -U (--other-user) takes a user name as its value.
assert.equal(programIndex(["sudo", "-l", "-U", "alice", "python3"]), 4);
