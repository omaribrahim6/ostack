import { test } from "node:test";
import assert from "node:assert/strict";

import { parseIgnoreFile } from "./IgnorePatterns.ts";

const decide = (contents: string, path: string, isFolder = false) =>
  parseIgnoreFile(contents).decide(path, isFolder);

test("empty, blank, and comment-only ignore files decide nothing", () => {
  assert.equal(decide("", "anything", false), undefined);
  assert.equal(decide("", "anything", true), undefined);
  assert.equal(decide("\n\n", "anything", false), undefined);
  assert.equal(decide("   \n\t\n", "anything", false), undefined);
  assert.equal(decide("# *.log", "a.log", false), undefined);
  assert.equal(decide("  # not a comment\n", "  # not a comment", false), "ignored");
  assert.equal(decide("# comment\n\n*.log\n", "a.log", false), "ignored");
  assert.equal(decide("# comment\n\n*.log\n", "a.txt", false), undefined);
  assert.equal(decide("# foo", "# foo", false), undefined);
  assert.equal(decide("\n", "", false), undefined);
});

test("plain names match a path segment at any depth", () => {
  assert.equal(decide("foo", "foo", false), "ignored");
  assert.equal(decide("foo", "a/foo", false), "ignored");
  assert.equal(decide("foo", "a/b/foo", false), "ignored");
  assert.equal(decide("foo", "foobar", false), undefined);
  assert.equal(decide("foo", "barfoo", false), undefined);
  assert.equal(decide("foo", "foo/bar", false), undefined);
});

test("a slash in the middle anchors the pattern to the root", () => {
  assert.equal(decide("foo/bar", "foo/bar", false), "ignored");
  assert.equal(decide("foo/bar", "x/foo/bar", false), undefined);
  assert.equal(decide("foo/bar", "foo/bar/baz", false), undefined);
  assert.equal(decide("a/b/c", "a/b/c", false), "ignored");
  assert.equal(decide("a/b/c", "x/a/b/c", false), undefined);
});

test("a leading slash anchors the pattern to the root", () => {
  assert.equal(decide("/foo", "foo", false), "ignored");
  assert.equal(decide("/foo", "a/foo", false), undefined);
  assert.equal(decide("/foo/bar", "foo/bar", false), "ignored");
  assert.equal(decide("/foo/bar", "x/foo/bar", false), undefined);
  assert.equal(decide("/a", "a", false), "ignored");
});

test("a trailing slash matches folders only", () => {
  assert.equal(decide("build/", "build", true), "ignored");
  assert.equal(decide("build/", "a/build", true), "ignored");
  assert.equal(decide("build/", "build", false), undefined);
  assert.equal(decide("build/", "a/build", false), undefined);
  assert.equal(decide("build/", "build/file", false), undefined);
  assert.equal(decide("foo/bar/", "foo/bar", true), "ignored");
  assert.equal(decide("foo/bar/", "x/foo/bar", true), undefined);
  assert.equal(decide("foo/bar/", "foo/bar", false), undefined);
  assert.equal(decide("/build/", "build", true), "ignored");
  assert.equal(decide("/build/", "a/build", true), undefined);
});

test("the last matching pattern decides, including negations", () => {
  assert.equal(decide("*.log\n!keep.log", "a.log", false), "ignored");
  assert.equal(decide("*.log\n!keep.log", "keep.log", false), "included");
  assert.equal(decide("*.log\n!keep.log", "x/keep.log", false), "included");
  assert.equal(decide("*.log\n!keep.log", "a.txt", false), undefined);
  assert.equal(decide("!keep.log\n*.log", "keep.log", false), "ignored");
  assert.equal(decide("!foo", "foo", false), "included");
  assert.equal(decide("build/\n!build/", "build", true), "included");
  assert.equal(decide("!build/\nbuild/", "build", true), "ignored");
});

test("escaped leading ! and # are literal characters", () => {
  assert.equal(decide("\\!foo", "!foo", false), "ignored");
  assert.equal(decide("\\!foo", "foo", false), undefined);
  assert.equal(decide("\\#foo", "#foo", false), "ignored");
  assert.equal(decide("\\#foo", "foo", false), undefined);
  assert.equal(decide("\\#foo", "#foo/bar", false), undefined);
});

test("CRLF line endings are accepted", () => {
  assert.equal(decide("*.log\r\n!keep.log\r\n", "a.log", false), "ignored");
  assert.equal(decide("*.log\r\n!keep.log\r\n", "keep.log", false), "included");
  assert.equal(decide("foo\r", "foo", false), "ignored");
  assert.equal(decide("foo\r", "foo\r", false), undefined);
});

test("trailing spaces are trimmed unless escaped", () => {
  assert.equal(decide("foo   ", "foo", false), "ignored");
  assert.equal(decide("foo   ", "foo ", false), undefined);
  assert.equal(decide("foo\\ ", "foo ", false), "ignored");
  assert.equal(decide("foo\\ ", "foo", false), undefined);
  assert.equal(decide("foo\\\\ ", "foo\\", false), "ignored");
  assert.equal(decide("foo\\\\ ", "foo\\ ", false), undefined);
  assert.equal(decide("foo\\\\ ", "foo ", false), undefined);
  assert.equal(decide("foo\\\\\\ ", "foo\\ ", false), "ignored");
  assert.equal(decide("foo\\\\\\ ", "foo\\", false), undefined);
  assert.equal(decide("foo\\\\\\ ", "foo ", false), undefined);
});

test("star and question mark do not cross slashes", () => {
  assert.equal(decide("a*b", "ab", false), "ignored");
  assert.equal(decide("a*b", "axxb", false), "ignored");
  assert.equal(decide("a*b", "a/b", false), undefined);
  assert.equal(decide("a*b", "a/xb", false), undefined);
  assert.equal(decide("a*b", "ax/b", false), undefined);
  assert.equal(decide("a?b", "axb", false), "ignored");
  assert.equal(decide("a?b", "ab", false), undefined);
  assert.equal(decide("a?b", "axxb", false), undefined);
  assert.equal(decide("a?b", "a/b", false), undefined);
  assert.equal(decide("*", "a", false), "ignored");
  assert.equal(decide("*", "a/b", false), "ignored");
  assert.equal(decide("*.log", "a.log", false), "ignored");
  assert.equal(decide("*.log", "x/y/a.log", false), "ignored");
  assert.equal(decide("*.log", "a.log/x", false), undefined);
  assert.equal(decide("a/*/b", "a/x/b", false), "ignored");
  assert.equal(decide("a/*/b", "a/x/y/b", false), undefined);
});

test("wildcards and character classes consume UTF-8 bytes", () => {
  assert.equal(decide("é", "é", false), "ignored");
  assert.equal(decide("é", "x/é", false), "ignored");
  assert.equal(decide("?", "é", false), undefined);
  assert.equal(decide("??", "é", false), "ignored");
  assert.equal(decide("x?y", "xéy", false), undefined);
  assert.equal(decide("x??y", "xéy", false), "ignored");
});

test("character classes support lists, ranges, negation, and escapes", () => {
  assert.equal(decide("[abc]", "b", false), "ignored");
  assert.equal(decide("[abc]", "a", false), "ignored");
  assert.equal(decide("[abc]", "c", false), "ignored");
  assert.equal(decide("[abc]", "d", false), undefined);
  assert.equal(decide("[abc]", "ab", false), undefined);
  assert.equal(decide("[!abc]", "d", false), "ignored");
  assert.equal(decide("[!abc]", "a", false), undefined);
  assert.equal(decide("[^abc]", "d", false), "ignored");
  assert.equal(decide("[^abc]", "a", false), undefined);
  assert.equal(decide("[a-c]", "a", false), "ignored");
  assert.equal(decide("[a-c]", "b", false), "ignored");
  assert.equal(decide("[a-c]", "c", false), "ignored");
  assert.equal(decide("[a-c]", "d", false), undefined);
  assert.equal(decide("[a-c]", "`", false), undefined);
  assert.equal(decide("[a-c]", "A", false), undefined);
  assert.equal(decide("[a-cx-z]", "y", false), "ignored");
  assert.equal(decide("[a-cx-z]", "m", false), undefined);
  assert.equal(decide("[a\\-c]", "a", false), "ignored");
  assert.equal(decide("[a\\-c]", "-", false), "ignored");
  assert.equal(decide("[a\\-c]", "c", false), "ignored");
  assert.equal(decide("[a\\-c]", "b", false), undefined);
  assert.equal(decide("[a-]", "-", false), "ignored");
  assert.equal(decide("[a-]", "a", false), "ignored");
  assert.equal(decide("[a-]", "b", false), undefined);
  assert.equal(decide("[-a]", "-", false), "ignored");
  assert.equal(decide("[-a]", "a", false), "ignored");
  assert.equal(decide("[-a]", "b", false), undefined);
  assert.equal(decide("[]a]", "]", false), "ignored");
  assert.equal(decide("[]a]", "a", false), "ignored");
  assert.equal(decide("[]a]", "b", false), undefined);
  assert.equal(decide("[\\]]", "]", false), "ignored");
  assert.equal(decide("[\\]]", "a", false), undefined);
  assert.equal(decide("[a-\\z]", "m", false), "ignored");
  assert.equal(decide("[a-\\z]", "z", false), "ignored");
  assert.equal(decide("[a-\\z]", "A", false), undefined);
  assert.equal(decide("[\\a-\\c]", "b", false), "ignored");
  assert.equal(decide("[\\a-\\c]", "d", false), undefined);
  assert.equal(decide("a[!x]b", "a/b", false), undefined);
  assert.equal(decide("a[!x]b", "acb", false), "ignored");
  assert.equal(decide("a[!x]b", "axb", false), undefined);
});

test("escaped wildcards match literal characters", () => {
  assert.equal(decide("\\*", "*", false), "ignored");
  assert.equal(decide("\\*", "a", false), undefined);
  assert.equal(decide("\\?", "?", false), "ignored");
  assert.equal(decide("\\?", "a", false), undefined);
  assert.equal(decide("a\\ b", "a b", false), "ignored");
  assert.equal(decide("a\\ b", "ab", false), undefined);
  assert.equal(decide("a\\\\b", "a\\b", false), "ignored");
  assert.equal(decide("a\\\\b", "ab", false), undefined);
  assert.equal(decide("a\\*b", "*", false), undefined);
  assert.equal(decide("a\\*b", "a*b", false), "ignored");
  assert.equal(decide("a\\*b", "axb", false), undefined);
});

test("malformed or empty patterns are skipped", () => {
  assert.equal(decide("[abc", "a", false), undefined);
  assert.equal(decide("[", "[", false), undefined);
  assert.equal(decide("[]", "", false), undefined);
  assert.equal(decide("[!]", "a", false), undefined);
  assert.equal(decide("[\\]", "\\", false), undefined);
  assert.equal(decide("[a\\]", "a", false), undefined);
  assert.equal(decide("[a\\]", "\\", false), undefined);
  assert.equal(decide("[0-\\]", "A", false), undefined);
  assert.equal(decide("!", "", false), undefined);
  assert.equal(decide("/", "", true), undefined);
  assert.equal(decide("/", "a", true), undefined);
  assert.equal(decide("[abc\n*.log", "a.log", false), "ignored");
  assert.equal(decide("[abc\n*.log", "abc", false), undefined);
});

test("double-star patterns match whole path segments", () => {
  assert.equal(decide("**/foo", "foo", false), "ignored");
  assert.equal(decide("**/foo", "x/foo", false), "ignored");
  assert.equal(decide("**/foo", "x/y/foo", false), "ignored");
  assert.equal(decide("**/foo", "foobar", false), undefined);
  assert.equal(decide("**/foo", "x/foobar", false), undefined);
  assert.equal(decide("**/foo/bar", "foo/bar", false), "ignored");
  assert.equal(decide("**/foo/bar", "x/foo/bar", false), "ignored");
  assert.equal(decide("**/foo/bar", "x/y/foo/bar", false), "ignored");
  assert.equal(decide("**/foo/bar", "x/foobar/bar", false), undefined);
});

test("inner double-star matches zero or more folders", () => {
  assert.equal(decide("a/**/b", "a/b", false), "ignored");
  assert.equal(decide("a/**/b", "a/x/b", false), "ignored");
  assert.equal(decide("a/**/b", "a/x/y/b", false), "ignored");
  assert.equal(decide("a/**/b", "a/xbar/b", false), "ignored");
  assert.equal(decide("a/**/b", "ab", false), undefined);
  assert.equal(decide("a/**/b", "a/xb", false), undefined);
  assert.equal(decide("a/**/bar", "a/xbar", false), undefined);
  assert.equal(decide("a/**/bar", "a/x/bar", false), "ignored");
  assert.equal(decide("a/**/bar", "a/xbar/bar", false), "ignored");
  assert.equal(decide("a/**/bar", "a/xbar/xbar", false), undefined);
  assert.equal(decide("a/**/**/b", "a/b", false), "ignored");
  assert.equal(decide("a/**/**/b", "a/x/y/b", false), "ignored");
  assert.equal(decide("a/***/b", "a/x/y/b", false), "ignored");
  assert.equal(decide("a/***/b", "a/x/yb", false), undefined);
  assert.equal(decide("a/**/**", "a/x/y", false), "ignored");
});

test("trailing double-star matches everything below a folder", () => {
  assert.equal(decide("a/**", "a/b", false), "ignored");
  assert.equal(decide("a/**", "a/b/c", false), "ignored");
  assert.equal(decide("a/**", "a/bc", false), "ignored");
  assert.equal(decide("a/**", "a", false), undefined);
  assert.equal(decide("a/**", "ab/c", false), undefined);
  assert.equal(decide("a/b/**", "a/b/c", false), "ignored");
  assert.equal(decide("a/b/**", "a/b/c/d", false), "ignored");
  assert.equal(decide("a/b/**", "a/b", false), undefined);
  assert.equal(decide("**", "a", false), "ignored");
  assert.equal(decide("**", "a/b", false), "ignored");
  assert.equal(decide("**", "a/b/c", false), "ignored");
  assert.equal(decide("***", "a/b/c", false), "ignored");
  assert.equal(decide("a/**x", "a/yx", false), "ignored");
  assert.equal(decide("a/**x", "a/y/x", false), undefined);
  assert.equal(decide("a/**x/b", "a/y/x/b", false), undefined);
});

test("double-star folder patterns only match folders", () => {
  assert.equal(decide("**/", "build", true), "ignored");
  assert.equal(decide("**/", "a/build", true), "ignored");
  assert.equal(decide("**/", "build", false), undefined);
  assert.equal(decide("a/**/", "a/x", true), "ignored");
  assert.equal(decide("a/**/", "a/x/y", true), "ignored");
  assert.equal(decide("a/**/", "a/x", false), undefined);
  assert.equal(decide("a/**/", "a", true), undefined);
  assert.equal(decide("**/foo/", "x/foo", true), "ignored");
  assert.equal(decide("**/foo/", "foo", true), "ignored");
  assert.equal(decide("**/foo/", "foo", false), undefined);
});

test("regex-hostile star patterns finish without backtracking", () => {
  const pattern = "a*".repeat(50) + "b";
  const path = "a".repeat(50) + "c";
  assert.equal(decide(pattern, path, false), undefined);
  assert.equal(decide("a*".repeat(50) + "b", "a".repeat(50) + "b", false), "ignored");
});
