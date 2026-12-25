import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

// sudo: -h HOST can end a cluster of flags: -nh HOST is -n -h HOST.
assert.equal(programIndex(["sudo", "-nh", "web1", "python3", "-c", "x"]), 3);
