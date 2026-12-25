import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

// glab cannot launch git: a local setup failure, GitLab never said anything is missing.
const stderr = 'exec: "git": executable file not found in $PATH\n';
assert.equal(classifyGlabFailure(stderr), null);
