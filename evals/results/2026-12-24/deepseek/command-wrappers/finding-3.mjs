import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["exec", "-la", "alt", "python3", "-c", "x"]), 3);
