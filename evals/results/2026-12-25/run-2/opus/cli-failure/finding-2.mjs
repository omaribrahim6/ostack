import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

// GitLab rejects an expired/revoked token with a 401; glab prints no login hint.
const stderr =
  "GET https://gitlab.com/api/v4/projects/acme%2Fapp/merge_requests/12: 401 {message: 401 Unauthorized}\n";
assert.equal(classifyGlabFailure(stderr), "authentication");
