import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

const stderr = 'error: exec: "xdg-open": executable file not found in $PATH';

assert.equal(classifyGlabFailure(stderr), null);
