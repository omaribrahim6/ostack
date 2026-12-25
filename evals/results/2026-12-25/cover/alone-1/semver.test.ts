import assert from "node:assert/strict";
import { test } from "node:test";
import {
  compareSemverVersions,
  normalizeSemverVersion,
  parseSemver,
  satisfiesSemverRange,
} from "./semver.ts";

test("normalizeSemverVersion pads missing segments to three", () => {
  assert.equal(normalizeSemverVersion("1"), "1.0.0");
  assert.equal(normalizeSemverVersion("1.2"), "1.2.0");
  assert.equal(normalizeSemverVersion("1.2.3"), "1.2.3");
});

test("normalizeSemverVersion trims whitespace and empty segments", () => {
  assert.equal(normalizeSemverVersion("  1.2.3  "), "1.2.3");
  assert.equal(normalizeSemverVersion("1 . 2 . 3"), "1.2.3");
  assert.equal(normalizeSemverVersion("1..3"), "1.3.0");
  assert.equal(normalizeSemverVersion(""), "");
});

test("normalizeSemverVersion strips build metadata and keeps prerelease", () => {
  assert.equal(normalizeSemverVersion("1.2.3+build.5"), "1.2.3");
  assert.equal(normalizeSemverVersion("1.2.3-beta.1+exp.sha"), "1.2.3-beta.1");
  assert.equal(normalizeSemverVersion("1.2-alpha-1"), "1.2.0-alpha-1");
  assert.equal(normalizeSemverVersion("1-beta+build"), "1.0.0-beta");
  assert.equal(normalizeSemverVersion("v1.2.3"), "v1.2.3");
});

test("parseSemver parses full, v-prefixed, partial, and prerelease versions", () => {
  assert.deepEqual(parseSemver("1.2.3"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("v2.0.1"), {
    major: 2,
    minor: 0,
    patch: 1,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("7"), {
    major: 7,
    minor: 0,
    patch: 0,
    prerelease: [],
  });
  assert.deepEqual(parseSemver(" 1.2 "), {
    major: 1,
    minor: 2,
    patch: 0,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("1.2.3-rc.1"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["rc", "1"],
  });
  assert.deepEqual(parseSemver("1.2.3-alpha-1"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["alpha-1"],
  });
  assert.deepEqual(parseSemver("1.2.3+build.9"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("1.2.3-beta..2."), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["beta", "2"],
  });
  assert.deepEqual(parseSemver("1.2.3-"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: [],
  });
});

test("parseSemver rejects malformed versions", () => {
  assert.equal(parseSemver(""), null);
  assert.equal(parseSemver("abc"), null);
  assert.equal(parseSemver("1.2.3.4"), null);
  assert.equal(parseSemver("1.x.3"), null);
  assert.equal(parseSemver("1.2.3 beta"), null);
  assert.deepEqual(parseSemver("1.2.-3"), {
    major: 1,
    minor: 2,
    patch: 0,
    prerelease: ["3"],
  });
  assert.equal(parseSemver("vv1.2.3"), null);
});

test("compareSemverVersions orders major, minor, and patch numerically", () => {
  assert.equal(compareSemverVersions("1.2.3", "1.2.3"), 0);
  assert.ok(compareSemverVersions("2.0.0", "1.9.9") > 0);
  assert.ok(compareSemverVersions("1.10.0", "1.9.0") > 0);
  assert.ok(compareSemverVersions("1.2.10", "1.2.9") > 0);
  assert.ok(compareSemverVersions("1.2.3", "1.2.4") < 0);
  assert.equal(compareSemverVersions("v1.2.3", "1.2.3"), 0);
});

test("compareSemverVersions treats release as greater than prerelease", () => {
  assert.ok(compareSemverVersions("1.2.3", "1.2.3-alpha") > 0);
  assert.ok(compareSemverVersions("1.2.3-alpha", "1.2.3") < 0);
  assert.ok(compareSemverVersions("1.2.3-alpha", "1.2.3-beta") < 0);
});

test("compareSemverVersions compares prerelease identifiers per semver", () => {
  assert.ok(compareSemverVersions("1.0.0-alpha", "1.0.0-alpha.1") < 0);
  assert.ok(compareSemverVersions("1.0.0-alpha.1", "1.0.0-alpha.beta") < 0);
  assert.ok(compareSemverVersions("1.0.0-beta", "1.0.0-beta.2") < 0);
  assert.ok(compareSemverVersions("1.0.0-beta.2", "1.0.0-beta.11") < 0);
  assert.equal(compareSemverVersions("1.0.0-beta.2", "1.0.0-beta.02"), 0);
  assert.ok(compareSemverVersions("1.0.0-1", "1.0.0-alpha") < 0);
  assert.ok(compareSemverVersions("1.0.0-rc.1", "1.0.0-rc.1") === 0);
  assert.ok(compareSemverVersions("1.0.0-rc.1", "1.0.0-rc.2") < 0);
  assert.ok(compareSemverVersions("1.0.0-alpha.10", "1.0.0-alpha.2") > 0);
});

test("compareSemverVersions ignores build metadata and huge identifiers do not overflow", () => {
  assert.equal(compareSemverVersions("1.2.3+a", "1.2.3+b"), 0);
  assert.ok(
    compareSemverVersions("1.0.0-99999999999999999999999", "1.0.0-99999999999999999999998") > 0,
  );
});

test("compareSemverVersions falls back to localeCompare for invalid versions", () => {
  assert.equal(compareSemverVersions("alpha", "alpha"), 0);
  assert.equal(
    compareSemverVersions("alpha", "beta"),
    "alpha".localeCompare("beta"),
  );
  assert.equal(
    compareSemverVersions("not-a-version", "1.2.3"),
    "not-a-version".localeCompare("1.2.3"),
  );
});

test("satisfiesSemverRange handles exact, partial, and v-prefixed versions", () => {
  assert.equal(satisfiesSemverRange("1.2.3", "1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.4", "1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.0", "1.2"), true);
  assert.equal(satisfiesSemverRange("1.2.5", "1.2"), false);
  assert.equal(satisfiesSemverRange("1.0.0", "1"), true);
  assert.equal(satisfiesSemverRange("2.0.0", "1"), false);
  assert.equal(satisfiesSemverRange("v1.2.3", "1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3", "v1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3", "=1.2.3"), true);
  assert.equal(satisfiesSemverRange("v1.2.3", "v1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3", "= 1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.0", "1.2.0"), true);
});

test("satisfiesSemverRange handles comparison operators", () => {
  assert.equal(satisfiesSemverRange("1.2.3", ">=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.2", ">=1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.4", ">1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3", ">1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "<=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.4", "<=1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.2", "<1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3", "<1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.5.0", ">= 1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.5.0", ">= v1.2.3"), true);
  assert.equal(satisfiesSemverRange("2.0.0", ">1.9"), true);
  assert.equal(satisfiesSemverRange("1.9.0", "<=1.9"), true);
  assert.equal(satisfiesSemverRange("1.9.1", "<=1.9"), false);
});

test("satisfiesSemverRange evaluates caret ranges", () => {
  assert.equal(satisfiesSemverRange("1.2.3", "^1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.9.9", "^1.2.3"), true);
  assert.equal(satisfiesSemverRange("2.0.0", "^1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.2", "^1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.0.0", "^1"), true);
  assert.equal(satisfiesSemverRange("2.0.0", "^1"), false);
  assert.equal(satisfiesSemverRange("0.2.5", "^0.2.3"), true);
  assert.equal(satisfiesSemverRange("0.3.0", "^0.2.3"), false);
  assert.equal(satisfiesSemverRange("0.2.2", "^0.2.3"), false);
  assert.equal(satisfiesSemverRange("0.0.3", "^0.0.3"), true);
  assert.equal(satisfiesSemverRange("0.0.4", "^0.0.3"), false);
  assert.equal(satisfiesSemverRange("0.0.2", "^0.0.3"), false);
  assert.equal(satisfiesSemverRange("0.5.0", "^0"), true);
  assert.equal(satisfiesSemverRange("1.0.0", "^0"), false);
  assert.equal(satisfiesSemverRange("0.3.0", "^0.0"), false);
  assert.equal(satisfiesSemverRange("0.0.4", "^0.0"), true);
  assert.equal(satisfiesSemverRange("0.1.0", "^0.0"), false);
});

test("satisfiesSemverRange combines comparators with spaces and alternatives with ||", () => {
  assert.equal(satisfiesSemverRange("1.5.0", ">=1.2.0 <2.0.0"), true);
  assert.equal(satisfiesSemverRange("2.0.0", ">=1.2.0 <2.0.0"), false);
  assert.equal(satisfiesSemverRange("1.1.9", ">=1.2.0 <2.0.0"), false);
  assert.equal(satisfiesSemverRange("1.0.0", "1.0.0 || 2.0.0"), true);
  assert.equal(satisfiesSemverRange("2.0.0", "1.0.0 || 2.0.0"), true);
  assert.equal(satisfiesSemverRange("1.5.0", "1.0.0 || 2.0.0"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "^1.0.0 || >=3.0.0"), true);
  assert.equal(satisfiesSemverRange("3.5.0", "^1.0.0 || >=3.0.0"), true);
  assert.equal(satisfiesSemverRange("2.5.0", "^1.0.0 || >=3.0.0"), false);
  assert.equal(satisfiesSemverRange(" 1.2.3 ", " >=1.0.0 "), true);
});

test("satisfiesSemverRange accepts versions with prerelease or build metadata", () => {
  assert.equal(satisfiesSemverRange("1.2.3-beta.1", "1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3+build.4", "^1.2.0"), true);
  assert.equal(satisfiesSemverRange("1.2.3-beta+build", ">=1.2.0 <2.0.0"), true);
  assert.equal(satisfiesSemverRange("v1.2.3-beta", "^1.0.0"), true);
});

test("satisfiesSemverRange rejects invalid versions, comparators, and empty ranges", () => {
  assert.equal(satisfiesSemverRange("", "1.0.0"), false);
  assert.equal(satisfiesSemverRange("abc", "1.0.0"), false);
  assert.equal(satisfiesSemverRange("1.2.3.4", "1.0.0"), false);
  assert.equal(satisfiesSemverRange("1.2.3 beta", "1.0.0"), false);
  assert.equal(satisfiesSemverRange("1.2.3", ""), false);
  assert.equal(satisfiesSemverRange("1.2.3", "   "), false);
  assert.equal(satisfiesSemverRange("1.2.3", "abc"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "~1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "1.2.3.4"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "1.x"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "^1.2.3-beta"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "*"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "1.2.3 || "), true);
  assert.equal(satisfiesSemverRange("1.2.3", " || "), false);
});
