import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";
assert.equal(classifyGlabFailure("glab: 404 Project Not Found (HTTP 404)"), "not-found");
assert.equal(
  classifyGlabFailure('Get "https://127.0.0.1:1/api/v4/projects/team404%2Frepo/merge_requests/404": dial tcp 127.0.0.1:1: connect: connection refused'),
  null,
);
