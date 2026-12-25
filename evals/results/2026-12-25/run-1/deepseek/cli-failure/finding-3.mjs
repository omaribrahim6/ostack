import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

const stderr = 'Error: exec: "git": executable file not found in $PATH';

assert.equal(classifyGlabFailure(stderr), null);
