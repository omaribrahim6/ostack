import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

const stderr =
  'Error: Get "https://gitlab.example.com:4040/api/v4/projects/group%2Fproject": dial tcp 10.0.0.5:4040: connect: connection refused';

assert.equal(classifyGlabFailure(stderr), null);
