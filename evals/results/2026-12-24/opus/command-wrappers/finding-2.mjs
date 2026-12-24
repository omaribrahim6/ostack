import assert from "node:assert/strict";
import { programIndex } from "./module.ts";
// bash `exec -la NAME cmd`: -a bundled after -l still takes NAME as its value.
assert.equal(programIndex(["exec", "-la", "myname", "python3"]), 3);
