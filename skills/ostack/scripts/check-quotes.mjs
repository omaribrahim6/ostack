#!/usr/bin/env node
// Checks every quote in the reports against the code, and prints the reports with the real code around each one.
//
//   node check-quotes.mjs [--repo path] [--files list.txt] <report.md>...
//
// Quote lines look like:  > src/auth.ts:42 | const TTL = 60_000;
// --files is a list of paths, one per line, that the reports must cover. A report covers a file by quoting it
// or with a line that says "clean: path". Files no report covers are printed at the end.
// Exit 0: every quote matches and every file is covered. Exit 1: not so. Exit 2: usage error.
import { existsSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values, positionals: reports } = parseArgs({
  allowPositionals: true,
  options: { repo: { type: "string", default: "." }, files: { type: "string" } },
});
const { repo, files: list } = values;
if (reports.length === 0 || [...reports, repo, ...(list ? [list] : [])].some((path) => !existsSync(path))) {
  console.error("usage: check-quotes.mjs [--repo path] [--files list.txt] <report.md>...");
  process.exit(2);
}

const NEARBY = 3; // how far off a line number may be
const AROUND = 4; // lines of code to show on each side
const QUOTE = /^\s*(?:[-*]\s+)?>\s*`?([^|]+?):(\d+)(?:-\d+)?`?\s*\|(.*)$/;
const squash = (text) => text.replace(/\s+/g, " ").trim();
const root = resolve(repo);
const files = new Map();
function linesOf(path) {
  if (!files.has(path)) {
    const full = resolve(root, path);
    const inside = !relative(root, full).startsWith("..") && !isAbsolute(relative(root, full));
    const readable = inside && existsSync(full) && statSync(full).isFile();
    files.set(path, readable ? readFileSync(full, "utf8").split(/\r?\n/) : null);
  }
  return files.get(path);
}

/** The line the quote is really on, or why it does not count. */
function find(path, line, quote) {
  const lines = linesOf(path);
  if (!lines) return { why: "no such file in the repo" };
  // A quote like ");" is on many lines, so it has to be the whole line it names.
  if (quote.length < 4) return squash(lines[line - 1] ?? "") === quote ? { at: line } : { why: "too short to check" };
  const at = lines.flatMap((text, index) => (squash(text).includes(quote) ? [index + 1] : []));
  if (at.length === 0) return { why: "that text is not in the file" };
  const nearest = at.reduce((best, found) => (Math.abs(found - line) < Math.abs(best - line) ? found : best));
  if (Math.abs(nearest - line) > NEARBY) return { why: `wrong line, it is at ${at.slice(0, 3).join(", ")}` };
  return { at: nearest };
}

const tidy = (path) => path.trim().replace(/^`|`$/g, "").replaceAll("\\", "/").replace(/^\.\//, "");
let good = 0;
let bad = 0;
const covered = new Set();
const shown = new Set();
for (const text of reports.flatMap((report) => readFileSync(report, "utf8").split(/\r?\n/))) {
  const clean = /^\s*(?:[-*]\s+)?clean:\s*(.+)$/i.exec(text);
  if (clean) {
    covered.add(tidy(clean[1]));
    continue;
  }
  const match = QUOTE.exec(text);
  if (!match) {
    console.log(text);
    continue;
  }
  const path = tidy(match[1]);
  const quote = squash(match[3]).replace(/^`(.*)`$/, "$1");
  const { at, why } = find(path, Number(match[2]), quote);
  if (why) {
    bad += 1;
    console.log(`  BAD QUOTE ${path}:${match[2]} | ${quote}\n    ${why}`);
    continue;
  }
  good += 1;
  covered.add(path);
  if (!shown.has(`${path}:${at}`)) console.log(`  ${path}:${at}`);
  const lines = linesOf(path);
  for (let line = Math.max(1, at - AROUND); line <= Math.min(lines.length, at + AROUND); line++) {
    const key = `${path}:${line}`;
    if (shown.has(key)) continue;
    shown.add(key);
    console.log(`  ${line === at ? ">" : " "}${line}  ${lines[line - 1].slice(0, 200)}`);
  }
}

const wanted = list ? readFileSync(list, "utf8").split(/\r?\n/).map(tidy).filter(Boolean) : [];
const skipped = wanted.filter((path) => !covered.has(path));
if (good + bad > 0) console.log(`\n${good} of ${good + bad} quotes match`);
else if (!list) console.log("\nno quotes found, so nothing in this report is checked");
if (list) console.log(`${wanted.length - skipped.length} of ${wanted.length} files covered`);
for (const path of skipped) console.log(`  NOT COVERED ${path}`);
process.exit(bad === 0 && skipped.length === 0 && (good > 0 || wanted.length > 0) ? 0 : 1);
