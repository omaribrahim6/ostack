import assert from "node:assert/strict";
import { programIndex } from "./module.ts";

assert.equal(programIndex(["exec", "-la", "zzz", "/usr/bin/echo", "hi"]), 3);
