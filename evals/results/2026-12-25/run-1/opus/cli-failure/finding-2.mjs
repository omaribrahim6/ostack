import assert from 'node:assert/strict';
import { classifyGlabFailure } from './module.ts';

// Revoked or expired token: GitLab answers 401 and the raw API error has no login hint.
const stderr =
  'GET https://gitlab.com/api/v4/projects/group%2Fapp/merge_requests/12: 401 {message: 401 Unauthorized}\n';
assert.equal(classifyGlabFailure(stderr), 'authentication');
