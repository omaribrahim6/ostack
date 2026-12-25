import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["exec", "-cla", "name", "echo", "hi"]), 3);
