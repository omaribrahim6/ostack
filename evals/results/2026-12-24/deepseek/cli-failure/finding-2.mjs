import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

const stderr = "ERROR: 401 Unauthorized";

assert.equal(classifyGlabFailure(stderr), "authentication");
