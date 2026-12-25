import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

const stderr =
  "GET https://gitlab.com/api/v4/projects/group%2Fproject/merge_requests/1: 401 {message: 401 Unauthorized}";

assert.equal(classifyGlabFailure(stderr), "authentication");
