import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

const stderr = `ERROR: failed to get merge request: Get "https://gitlab.example.com/api/v4/projects/1404/merge_requests/7": dial tcp 10.0.0.5:443: connect: connection refused`;

assert.equal(classifyGlabFailure(stderr), null);
