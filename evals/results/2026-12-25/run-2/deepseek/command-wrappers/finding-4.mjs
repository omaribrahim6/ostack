import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["sudo", "-Eh", "host", "python3", "-c", "x"]), 3);
