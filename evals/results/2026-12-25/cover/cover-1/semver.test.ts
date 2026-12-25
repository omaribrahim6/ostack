import assert from "node:assert/strict";
import { test } from "node:test";
import {
  compareSemverVersions,
  normalizeSemverVersion,
  parseSemver,
  satisfiesSemverRange,
} from "./semver.ts";

test("normalizeSemverVersion keeps complete versions and trims whitespace", () => {
  assert.equal(normalizeSemverVersion("1.2.3"), "1.2.3");
  assert.equal(normalizeSemverVersion(" 1.2.3 "), "1.2.3");
  assert.equal(normalizeSemverVersion(" 1 . 2 . 3 "), "1.2.3");
  assert.equal(normalizeSemverVersion("0.0.0"), "0.0.0");
});

test("normalizeSemverVersion pads missing minor and patch segments", () => {
  assert.equal(normalizeSemverVersion("1"), "1.0.0");
  assert.equal(normalizeSemverVersion("1.2"), "1.2.0");
  assert.equal(normalizeSemverVersion("0"), "0.0.0");
  assert.equal(normalizeSemverVersion("1.2.3.4"), "1.2.3.4");
});

test("normalizeSemverVersion drops build metadata and preserves prerelease", () => {
  assert.equal(normalizeSemverVersion("1.2.3+build.5"), "1.2.3");
  assert.equal(normalizeSemverVersion("1.2.3-alpha.1+2024"), "1.2.3-alpha.1");
  assert.equal(normalizeSemverVersion("1.2.3+exp.sha-1"), "1.2.3");
  assert.equal(normalizeSemverVersion("1.2.3-alpha"), "1.2.3-alpha");
  assert.equal(normalizeSemverVersion("1.2.3-alpha-beta.1"), "1.2.3-alpha-beta.1");
});

test("normalizeSemverVersion handles empty input", () => {
  assert.equal(normalizeSemverVersion(""), "");
  assert.equal(normalizeSemverVersion("   "), "");
});

test("parseSemver parses complete, partial, prefixed, and annotated versions", () => {
  assert.deepEqual(parseSemver("1.2.3"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("0.0.0"), {
    major: 0,
    minor: 0,
    patch: 0,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("1"), {
    major: 1,
    minor: 0,
    patch: 0,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("1.2"), {
    major: 1,
    minor: 2,
    patch: 0,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("v1.2.3"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("  v1.2.3-alpha.1  "), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["alpha", "1"],
  });
  assert.deepEqual(parseSemver("1.2.3+20130313144700"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: [],
  });
  assert.deepEqual(parseSemver("1.2.3-beta+exp.sha"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["beta"],
  });
  assert.deepEqual(parseSemver("10.20.30"), {
    major: 10,
    minor: 20,
    patch: 30,
    prerelease: [],
  });
});

test("parseSemver parses prerelease identifiers including hyphens and single characters", () => {
  assert.deepEqual(parseSemver("1.2.3-alpha.1"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["alpha", "1"],
  });
  assert.deepEqual(parseSemver("1.2.3-alpha-beta.rc.1"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["alpha-beta", "rc", "1"],
  });
  assert.deepEqual(parseSemver("1.2.3-a.1"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["a", "1"],
  });
  assert.deepEqual(parseSemver("1.2.3--"), {
    major: 1,
    minor: 2,
    patch: 3,
    prerelease: ["-"],
  });
});

test("parseSemver rejects empty, malformed, and misplaced version input", () => {
  assert.equal(parseSemver(""), null);
  assert.equal(parseSemver("   "), null);
  assert.equal(parseSemver("v"), null);
  assert.equal(parseSemver("1.2.3.4"), null);
  assert.equal(parseSemver("1.2.x"), null);
  assert.equal(parseSemver("a.b.c"), null);
  assert.equal(parseSemver("1.2.3abc"), null);
  assert.equal(parseSemver("0x1.2.3"), null);
  assert.equal(parseSemver("1.0x2.3"), null);
  assert.equal(parseSemver("1.2.0x3"), null);
});

test("parseSemver rejects numbers that overflow to a non-integer", () => {
  const huge = "9".repeat(400);
  assert.equal(parseSemver(`${huge}.0.0`), null);
  assert.equal(parseSemver(`0.${huge}.0`), null);
  assert.equal(parseSemver(`0.0.${huge}`), null);
});

test("compareSemverVersions orders major, minor, and patch numerically", () => {
  assert.ok(compareSemverVersions("2.0.0", "1.9.9") > 0);
  assert.ok(compareSemverVersions("1.9.9", "2.0.0") < 0);
  assert.ok(compareSemverVersions("1.10.0", "1.2.0") > 0);
  assert.ok(compareSemverVersions("1.2.0", "1.10.0") < 0);
  assert.ok(compareSemverVersions("1.2.10", "1.2.2") > 0);
  assert.ok(compareSemverVersions("1.2.2", "1.2.10") < 0);
  assert.equal(compareSemverVersions("1.2.3", "1.2.3"), 0);
  assert.equal(compareSemverVersions("v1.2.3", "1.2.3"), 0);
  assert.equal(compareSemverVersions("1.2", "1.2.0"), 0);
});

test("compareSemverVersions follows semantic prerelease precedence", () => {
  const ordered = [
    "1.0.0-alpha",
    "1.0.0-alpha.1",
    "1.0.0-alpha.beta",
    "1.0.0-beta",
    "1.0.0-beta.2",
    "1.0.0-beta.11",
    "1.0.0-rc.1",
    "1.0.0",
  ];
  for (let index = 0; index < ordered.length - 1; index += 1) {
    assert.equal(compareSemverVersions(ordered[index], ordered[index + 1]), -1);
    assert.equal(compareSemverVersions(ordered[index + 1], ordered[index]), 1);
  }
  for (const version of ordered) {
    assert.equal(compareSemverVersions(version, version), 0);
  }
});

test("compareSemverVersions compares numeric prerelease identifiers as numbers", () => {
  assert.equal(compareSemverVersions("1.0.0-2", "1.0.0-10"), -1);
  assert.equal(compareSemverVersions("1.0.0-10", "1.0.0-2"), 1);
  assert.equal(compareSemverVersions("1.0.0-1", "1.0.0-1"), 0);
});

test("compareSemverVersions ranks numeric prerelease identifiers below non-numeric ones", () => {
  assert.equal(compareSemverVersions("1.0.0-1", "1.0.0--"), -1);
  assert.equal(compareSemverVersions("1.0.0--", "1.0.0-1"), 1);
  assert.equal(compareSemverVersions("1.0.0-1", "1.0.0-alpha"), -1);
  assert.equal(compareSemverVersions("1.0.0-alpha", "1.0.0-1"), 1);
});

test("compareSemverVersions compares non-numeric prerelease identifiers lexically", () => {
  assert.equal(compareSemverVersions("1.0.0-alpha", "1.0.0-beta"), -1);
  assert.equal(compareSemverVersions("1.0.0-beta", "1.0.0-alpha"), 1);
  assert.equal(compareSemverVersions("1.0.0-alpha", "1.0.0-alpha"), 0);
});

test("compareSemverVersions ranks a release above its prereleases", () => {
  assert.equal(compareSemverVersions("1.0.0", "1.0.0-alpha"), 1);
  assert.equal(compareSemverVersions("1.0.0-alpha", "1.0.0"), -1);
  assert.equal(compareSemverVersions("1.0.0", "1.0.0"), 0);
});

test("compareSemverVersions falls back to string comparison for invalid versions", () => {
  assert.ok(compareSemverVersions("not-a-version", "1.0.0") > 0);
  assert.ok(compareSemverVersions("1.0.0", "not-a-version") < 0);
  assert.ok(compareSemverVersions("alpha", "beta") < 0);
});

test("satisfiesSemverRange matches exact versions and partial versions", () => {
  assert.equal(satisfiesSemverRange("1.2.3", "1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3", "=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.4", "=1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.2", "=1.2.3"), false);
  assert.equal(satisfiesSemverRange("1", "=1.0.0"), true);
  assert.equal(satisfiesSemverRange("1.2", "=1.2.0"), true);
  assert.equal(satisfiesSemverRange("1.0.0", "=1"), true);
  assert.equal(satisfiesSemverRange("1.0.1", "=1"), false);
  assert.equal(satisfiesSemverRange("1.2.0", "=1.2"), true);
  assert.equal(satisfiesSemverRange("1.2.1", "=1.2"), false);
  assert.equal(satisfiesSemverRange("1", "1"), true);
});

test("satisfiesSemverRange accepts v prefixes, whitespace, and build metadata", () => {
  assert.equal(satisfiesSemverRange("v1.2.3", "=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3", "=v1.2.3"), true);
  assert.equal(satisfiesSemverRange("  v1.2.3  ", "  >= 1.0.0  "), true);
  assert.equal(satisfiesSemverRange("1.2.3+build.5", "=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3+0", "=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3+build.0", "=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.3-0", ">=1.0.0"), true);
});

test("satisfiesSemverRange handles >=, >, <=, <, and = at boundaries", () => {
  assert.equal(satisfiesSemverRange("1.2.3", ">=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.4", ">=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.2", ">=1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.3", ">1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.4", ">1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.2", ">1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "<=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.2", "<=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.4", "<=1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "<1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.2", "<1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.4", "<1.2.3"), false);
  assert.equal(satisfiesSemverRange("2.0.0", ">=1.9.9"), true);
  assert.equal(satisfiesSemverRange("1.0.0", ">=2.0.0"), false);
  assert.equal(satisfiesSemverRange("1.5.0", ">=1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.1.9", ">=1.2.3"), false);
});

test("satisfiesSemverRange handles caret ranges for non-zero majors", () => {
  assert.equal(satisfiesSemverRange("1.2.3", "^1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.2.2", "^1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.5.0", "^1.2.3"), true);
  assert.equal(satisfiesSemverRange("1.9.9", "^1.2.3"), true);
  assert.equal(satisfiesSemverRange("2.0.0", "^1.2.3"), false);
  assert.equal(satisfiesSemverRange("0.9.9", "^1.2.3"), false);
  assert.equal(satisfiesSemverRange("1.0.0", "^1"), true);
  assert.equal(satisfiesSemverRange("1.9.9", "^1"), true);
  assert.equal(satisfiesSemverRange("2.0.0", "^1"), false);
  assert.equal(satisfiesSemverRange("0.9.9", "^1"), false);
  assert.equal(satisfiesSemverRange("1.5.0", "^ 1.2.3"), true);
});

test("satisfiesSemverRange handles caret ranges for zero majors", () => {
  assert.equal(satisfiesSemverRange("0.2.3", "^0.2.3"), true);
  assert.equal(satisfiesSemverRange("0.2.2", "^0.2.3"), false);
  assert.equal(satisfiesSemverRange("0.2.5", "^0.2.3"), true);
  assert.equal(satisfiesSemverRange("0.3.0", "^0.2.3"), false);
  assert.equal(satisfiesSemverRange("1.2.0", "^0.2.3"), false);
  assert.equal(satisfiesSemverRange("0.1.9", "^0.2.3"), false);
  assert.equal(satisfiesSemverRange("0.2.0", "^0.2"), true);
  assert.equal(satisfiesSemverRange("0.2.9", "^0.2"), true);
  assert.equal(satisfiesSemverRange("0.3.0", "^0.2"), false);
  assert.equal(satisfiesSemverRange("0.1.0", "^0.1.0"), true);
  assert.equal(satisfiesSemverRange("0.1.5", "^0.1.0"), true);
  assert.equal(satisfiesSemverRange("0.2.0", "^0.1.0"), false);
  assert.equal(satisfiesSemverRange("0.0.3", "^0.0.3"), true);
  assert.equal(satisfiesSemverRange("0.0.2", "^0.0.3"), false);
  assert.equal(satisfiesSemverRange("0.0.4", "^0.0.3"), false);
  assert.equal(satisfiesSemverRange("0.1.0", "^0.0.3"), false);
  assert.equal(satisfiesSemverRange("1.0.0", "^0.0.3"), false);
  assert.equal(satisfiesSemverRange("0.0.0", "^0.0"), true);
  assert.equal(satisfiesSemverRange("0.0.9", "^0.0"), true);
  assert.equal(satisfiesSemverRange("0.1.0", "^0.0"), false);
  assert.equal(satisfiesSemverRange("0.0.0", "^0"), true);
  assert.equal(satisfiesSemverRange("0.9.9", "^0"), true);
  assert.equal(satisfiesSemverRange("1.0.0", "^0"), false);
  assert.equal(satisfiesSemverRange("0.0.0", "^0.0.0"), true);
  assert.equal(satisfiesSemverRange("0.0.1", "^0.0.0"), false);
});

test("satisfiesSemverRange combines comparators with AND and groups with OR", () => {
  assert.equal(satisfiesSemverRange("1.5.0", ">=1.0.0 <2.0.0"), true);
  assert.equal(satisfiesSemverRange("2.0.0", ">=1.0.0 <2.0.0"), false);
  assert.equal(satisfiesSemverRange("0.9.0", ">=1.0.0 <2.0.0"), false);
  assert.equal(satisfiesSemverRange("1.0.0", "1.0.0 || 2.0.0"), true);
  assert.equal(satisfiesSemverRange("2.0.0", "1.0.0 || 2.0.0"), true);
  assert.equal(satisfiesSemverRange("1.5.0", "1.0.0 || 2.0.0"), false);
  assert.equal(satisfiesSemverRange("1.5.0", ">=1.0.0 <2.0.0 || >=3.0.0"), true);
  assert.equal(satisfiesSemverRange("3.0.0", ">=1.0.0 <2.0.0 || >=3.0.0"), true);
  assert.equal(satisfiesSemverRange("2.5.0", ">=1.0.0 <2.0.0 || >=3.0.0"), false);
});

test("satisfiesSemverRange rejects invalid versions, ranges, and empty input", () => {
  assert.equal(satisfiesSemverRange("not-a-version", ">=1.0.0"), false);
  assert.equal(satisfiesSemverRange("", ">=0.0.0"), false);
  assert.equal(satisfiesSemverRange("1.2.3.4", ">=0.0.0"), false);
  assert.equal(satisfiesSemverRange("1.2.3-", ">=0.0.0"), false);
  assert.equal(satisfiesSemverRange("1.2.3", ""), false);
  assert.equal(satisfiesSemverRange("1.2.3", "   "), false);
  assert.equal(satisfiesSemverRange("1.2.3", "||"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "not-a-range"), false);
  assert.equal(satisfiesSemverRange("1.2.3", "1.2.3.4"), false);
  assert.equal(satisfiesSemverRange("1.2.3", ">=abc"), false);
});
