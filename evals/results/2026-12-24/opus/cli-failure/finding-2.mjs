import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

// git is missing from PATH. That is a local setup problem, not GitLab saying the
// project or merge request does not exist.
const stderr = 'exec: "git": executable file not found in $PATH';
assert.equal(classifyGlabFailure(stderr), null);
