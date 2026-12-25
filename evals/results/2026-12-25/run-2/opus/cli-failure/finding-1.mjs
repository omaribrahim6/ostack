import assert from "node:assert/strict";
import { classifyGlabFailure } from "./module.ts";

// Network failure on merge request !1404: the "404" is only part of the ID in the URL.
const stderr =
  'Get "https://gitlab.com/api/v4/projects/acme%2Fapp/merge_requests/1404": dial tcp 172.65.251.78:443: i/o timeout\n';
assert.equal(classifyGlabFailure(stderr), null);
