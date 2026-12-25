import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

const stderr =
  'Get "https://gitlab.example.com/api/v4/projects/team%2Fservice-404": dial tcp 10.0.0.5:443: connect: connection refused';

assert.equal(classifyGlabFailure(stderr), null);
