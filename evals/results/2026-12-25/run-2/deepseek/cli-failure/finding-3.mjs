import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

const stderr =
  "GET https://gitlab.com/api/v4/projects/team%2Fservice: 401 Unauthorized";

assert.equal(classifyGlabFailure(stderr), "authentication");
