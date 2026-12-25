import assert from "node:assert/strict";
import { test } from "node:test";
import { parseIgnoreFile } from "./IgnorePatterns.ts";

test("parseIgnoreFile returns undefined when nothing matches", () => {
  const ignore = parseIgnoreFile("");
  assert.equal(ignore.decide("foo.txt", false), undefined);
  assert.equal(ignore.decide("dir", true), undefined);
});

test("ignore comments, blank lines, and CRLF line endings", () => {
  const ignore = parseIgnoreFile("# comment\r\n\r\n# another\r\n*.log\r\n");
  assert.equal(ignore.decide("debug.log", false), "ignored");
  assert.equal(ignore.decide("comment", false), undefined);
});

test("escaped leading # and ! are literal characters", () => {
  const ignore = parseIgnoreFile("\\#hash\n\\!bang\n");
  assert.equal(ignore.decide("#hash", false), "ignored");
  assert.equal(ignore.decide("!bang", false), "ignored");
  assert.equal(ignore.decide("!other", false), undefined);
});

test("trailing unescaped spaces are stripped, escaped spaces are kept", () => {
  const ignore = parseIgnoreFile("foo   \nbar\\ \nbaz\\  \n");
  assert.equal(ignore.decide("foo", false), "ignored");
  assert.equal(ignore.decide("foo   ", false), undefined);
  assert.equal(ignore.decide("bar ", false), "ignored");
  assert.equal(ignore.decide("bar", false), undefined);
  assert.equal(ignore.decide("baz ", false), "ignored");
  assert.equal(ignore.decide("baz  ", false), undefined);
});

test("last matching pattern wins and negation includes", () => {
  const ignore = parseIgnoreFile("*.log\n!keep.log\n");
  assert.equal(ignore.decide("keep.log", false), "included");
  assert.equal(ignore.decide("other.log", false), "ignored");
  assert.equal(ignore.decide("keep.txt", false), undefined);

  const reversed = parseIgnoreFile("!*.log\nkeep.log\n");
  assert.equal(reversed.decide("keep.log", false), "ignored");
  assert.equal(reversed.decide("other.log", false), "included");
});

test("unanchored patterns match at any directory level", () => {
  const ignore = parseIgnoreFile("foo\n*.log\n");
  assert.equal(ignore.decide("foo", false), "ignored");
  assert.equal(ignore.decide("a/foo", false), "ignored");
  assert.equal(ignore.decide("a/b/foo", false), "ignored");
  assert.equal(ignore.decide("foobar", false), undefined);
  assert.equal(ignore.decide("a/b.log", false), "ignored");
  assert.equal(ignore.decide("a/b/c.log", false), "ignored");
  assert.equal(ignore.decide("fooa/foo", false), "ignored");
});

test("anchored patterns with a slash match from the root only", () => {
  const ignore = parseIgnoreFile("/root\na/b\n");
  assert.equal(ignore.decide("root", false), "ignored");
  assert.equal(ignore.decide("sub/root", false), undefined);
  assert.equal(ignore.decide("a/b", false), "ignored");
  assert.equal(ignore.decide("x/a/b", false), undefined);
});

test("folder-only patterns match folders only, anywhere unless anchored", () => {
  const ignore = parseIgnoreFile("build/\nfoo/bar/\n");
  assert.equal(ignore.decide("build", true), "ignored");
  assert.equal(ignore.decide("build", false), undefined);
  assert.equal(ignore.decide("sub/build", true), "ignored");
  assert.equal(ignore.decide("build/out", false), undefined);
  assert.equal(ignore.decide("foo/bar", true), "ignored");
  assert.equal(ignore.decide("foo/bar", false), undefined);
  assert.equal(ignore.decide("x/foo/bar", true), undefined);
});

test("star and question mark do not cross directory separators", () => {
  const ignore = parseIgnoreFile("*.log\n?.txt\na/*/b\n");
  assert.equal(ignore.decide("a/b.log/x", false), undefined);
  assert.equal(ignore.decide("a.log", false), "ignored");
  assert.equal(ignore.decide("a.txt", false), "ignored");
  assert.equal(ignore.decide("ab.txt", false), undefined);
  assert.equal(ignore.decide("a/x/b", false), "ignored");
  assert.equal(ignore.decide("a/x/y/b", false), undefined);
});

test("double-star segments match zero or more directories", () => {
  assert.equal(parseIgnoreFile("**/foo").decide("foo", false), "ignored");
  assert.equal(parseIgnoreFile("**/foo").decide("a/foo", false), "ignored");
  assert.equal(parseIgnoreFile("**/foo").decide("a/b/foo", false), "ignored");
  assert.equal(parseIgnoreFile("**/foo").decide("a/barfoo", false), undefined);

  assert.equal(parseIgnoreFile("a/**/b").decide("a/b", false), "ignored");
  assert.equal(parseIgnoreFile("a/**/b").decide("a/x/b", false), "ignored");
  assert.equal(parseIgnoreFile("a/**/b").decide("a/x/y/b", false), "ignored");
  assert.equal(parseIgnoreFile("a/**/b").decide("ax/b", false), undefined);

  assert.equal(parseIgnoreFile("foo/**").decide("foo", false), undefined);
  assert.equal(parseIgnoreFile("foo/**").decide("foo/a", false), "ignored");
  assert.equal(parseIgnoreFile("foo/**").decide("foo/a/b", false), "ignored");
  assert.equal(parseIgnoreFile("foo/**").decide("bar/foo/a", false), undefined);
});

test("inner globstars only act as folders, not as arbitrary infix wildcards", () => {
  const ignore = parseIgnoreFile("a**b\n");
  assert.equal(ignore.decide("axxb", false), "ignored");
  assert.equal(ignore.decide("a/b", false), undefined);
  assert.equal(ignore.decide("a/x/b", false), undefined);

  const triple = parseIgnoreFile("x/***/y");
  assert.equal(triple.decide("x/a/y", false), "ignored");
  assert.equal(triple.decide("x/y", false), "ignored");
  assert.equal(triple.decide("x/a/b/y", false), "ignored");
  assert.equal(triple.decide("x/y/z", false), undefined);
});

test("character classes support ranges, negation, and literal ] or -", () => {
  const ignore = parseIgnoreFile(
    "[a-c].txt\n[!a-c].dat\n[^0-9].bin\n[]x].md\n[a-].end\n",
  );
  assert.equal(ignore.decide("a.txt", false), "ignored");
  assert.equal(ignore.decide("b.txt", false), "ignored");
  assert.equal(ignore.decide("c.txt", false), "ignored");
  assert.equal(ignore.decide("d.txt", false), undefined);

  assert.equal(ignore.decide("a.dat", false), undefined);
  assert.equal(ignore.decide("d.dat", false), "ignored");

  assert.equal(ignore.decide("5.bin", false), undefined);
  assert.equal(ignore.decide("x.bin", false), "ignored");

  assert.equal(ignore.decide("].md", false), "ignored");
  assert.equal(ignore.decide("x.md", false), "ignored");
  assert.equal(ignore.decide("y.md", false), undefined);

  assert.equal(ignore.decide("-.end", false), "ignored");
  assert.equal(ignore.decide("a.end", false), "ignored");
});

test("character classes never match a slash and unclosed classes are ignored", () => {
  assert.equal(parseIgnoreFile("a[/]b").decide("a/b", false), undefined);
  assert.equal(parseIgnoreFile("[abc").decide("a", false), undefined);
  assert.equal(parseIgnoreFile("foo[").decide("foo[", false), undefined);
  assert.equal(parseIgnoreFile("a[!x]b").decide("a/b", false), undefined);
});

test("backslash escapes glob metacharacters", () => {
  const ignore = parseIgnoreFile("a\\*b\na\\?c\\[d\\]\n");
  assert.equal(ignore.decide("a*b", false), "ignored");
  assert.equal(ignore.decide("axb", false), undefined);
  assert.equal(ignore.decide("a?c[d]", false), "ignored");
  assert.equal(ignore.decide("abc[d]", false), undefined);
});

test("single and double star literals inside patterns", () => {
  assert.equal(parseIgnoreFile("a*b").decide("ab", false), "ignored");
  assert.equal(parseIgnoreFile("a*b").decide("axxxb", false), "ignored");
  assert.equal(parseIgnoreFile("a/*b").decide("a/x/yb", false), undefined);
  assert.equal(parseIgnoreFile("***").decide("anything", false), "ignored");
  assert.equal(parseIgnoreFile("***").decide("a/b", false), "ignored");
});

test("UTF-8 paths match wildcards and escaped characters", () => {
  const ignore = parseIgnoreFile("é*\n*ü\n");
  assert.equal(ignore.decide("éx", false), "ignored");
  assert.equal(ignore.decide("xü", false), "ignored");
  assert.equal(ignore.decide("xé", false), undefined);
});

test("matching does not backtrack exponentially on adversarial patterns", () => {
  const ignore = parseIgnoreFile(`${"a*".repeat(30)}b\n`);
  const start = Date.now();
  assert.equal(ignore.decide(`${"a".repeat(200)}c`, false), undefined);
  assert.ok(Date.now() - start < 2000);
});

