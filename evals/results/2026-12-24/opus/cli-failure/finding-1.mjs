import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

// Network failure against a self-hosted GitLab on port 4040: the connection was refused,
// nothing says the project is gone. "404" only appears inside the port number.
const stderr =
  'Get "https://gitlab.internal:4040/api/v4/projects/team%2Fapp/merge_requests/7": dial tcp 10.1.2.3:4040: connect: connection refused';
assert.equal(classifyGlabFailure(stderr), null);
