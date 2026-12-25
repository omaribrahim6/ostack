import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

// bash exec takes clustered flags: -la NAME is -l -a NAME.
assert.equal(programIndex(["exec", "-la", "myname", "python3", "-c", "x"]), 3);
