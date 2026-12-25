import assert from 'node:assert/strict';
import { classifyGlabFailure } from './module.ts';

// git is missing from PATH: a local failure, GitLab never said anything was missing.
const stderr = 'exec: "git": executable file not found in $PATH\n';
assert.equal(classifyGlabFailure(stderr), null);
