#!/usr/bin/env node
// Finds code the tests do not check. It breaks one thing at a time, takes out a block or flips a comparison, and runs
// the tests. If they still pass, nothing checks that line. Every file is put back.
//
//   node gaps.mjs --test "node --test" src/price.ts src/cart.ts    checks these files
//   node gaps.mjs --test "npm test" [--base main]                  checks the lines this branch changed
//
// It edits files where they are, so leave them alone while it runs.
// Exit 0: no gaps. Exit 1: gaps found. Exit 2: usage or setup error.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { parseArgs } from "node:util";

const NOT_CODE =
  /(^|\/)(tests?|__tests__|spec|fixtures|__snapshots__)\/|[._-](test|spec)\.\w+$|(^|\/)test_[^/]+\.py$|\.(md|mdx|txt|json|jsonc|ya?ml|toml|lock|css|scss|svg|html|snap|csv|sql)$|(^|\/)(\.[^/]+|[^/.]+)$|\.config\.\w+$|\.d\.ts$/;
const COMMENT = /^\s*(\/\/|\/?\*|#(?!\[))/;
const CLOSER = /^\s*([)}\]]|<\/|(end|else|elif|except|finally|catch|rescue|ensure)\b)/;
const TYPE_ONLY = /^\s*(import\s+type|(export\s+)?(declare|interface|type)\s)/;
const FLIPS = [
  [/ === /g, " !== "], [/ !== /g, " === "], [/ == /g, " != "], [/ != /g, " == "],
  [/ < /g, " <= "], [/ <= /g, " < "], [/ > /g, " >= "], [/ >= /g, " > "],
  [/ && /g, " || "], [/ \|\| /g, " && "], [/ and /g, " or "], [/ or /g, " and "],
  [/\btrue\b/g, "false"], [/\bfalse\b/g, "true"], [/\bTrue\b/g, "False"], [/\bFalse\b/g, "True"],
  [/(?<![\w.$#"'`-])\d[\d_]*(?![\w."'`])/g, (n) => String(Number(n.replaceAll("_", "")) + 1)],
];

const stop = (message) => {
  console.error(message);
  process.exit(2);
};
const { values, positionals } = parseArgs({ allowPositionals: true, options: { test: { type: "string" }, base: { type: "string" } } });
if (!values.test) stop('usage: gaps.mjs --test "<test command>" [--base main] [files]');

const git = (...args) => {
  try {
    return execFileSync("git", ["-c", "core.quotepath=off", ...args], { encoding: "utf8", maxBuffer: 1e9, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
};

/** Files with the line ranges to check, counted from 0, the end not included. */
function changed() {
  const root = git("rev-parse", "--show-toplevel") || stop("not in a git repo, so name the files to check");
  const base = values.base ?? [git("symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"), "main", "master"].find((ref) => ref && git("rev-parse", "--verify", "-q", ref));
  const from = (base && git("merge-base", base, "HEAD")) || stop("no base branch found, so pass --base or name the files to check");
  return git("-C", root, "diff", "--name-only", "--no-renames", "--diff-filter=AM", from)
    .split("\n")
    .filter((path) => path && !NOT_CODE.test(path))
    .map((path) => ({
      path: resolve(root, path),
      ranges: [...git("-C", root, "diff", "-U0", "--no-renames", from, "--", path).matchAll(/^@@ .*? \+(\d+)(?:,(\d+))? @@/gm)].map(([, start, count = "1"]) => [start - 1, start - 1 + Number(count)]),
    }));
}
const files = positionals.length > 0 ? positionals.map((path) => ({ path: resolve(path), ranges: [[0, Infinity]] })) : changed();
for (const { path } of files) if (!existsSync(path)) stop(`no such file: ${path}`);
if (files.length === 0) stop("no code changed on this branch");

const indent = (line) => /^\s*/.exec(line)[0].replaceAll("\t", "    ").length;
const isBlank = (line) => line.trim() === "";

/** The blocks in lines[start..end): a line, everything indented under it, and the lines that close it. */
function blocksIn(lines, start, end) {
  const blocks = [];
  let at = start;
  while (at < end) {
    const first = at;
    at += 1;
    if (isBlank(lines[first]) || CLOSER.test(lines[first]) || COMMENT.test(lines[first])) continue;
    const depth = indent(lines[first]);
    const closes = () => indent(lines[at]) === depth && CLOSER.test(lines[at]);
    while (at < end && (isBlank(lines[at]) || indent(lines[at]) > depth || closes())) at += 1;
    // Git can credit a new block's last line to the old code when both end the same way.
    if (at === end && at < lines.length && closes()) at += 1;
    let last = at;
    while (isBlank(lines[last - 1])) last -= 1;
    if (!TYPE_ONLY.test(lines[first])) blocks.push({ first, last });
  }
  return blocks;
}

let limit = 10 * 60_000;
function passes() {
  return new Promise((done) => {
    const group = process.platform !== "win32";
    const child = spawn(values.test, { shell: true, stdio: ["ignore", "pipe", "pipe"], detached: group });
    let output = "";
    let timedOut = false;
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => (output = (output + chunk).slice(-3000)));
    const timer = setTimeout(() => {
      timedOut = true;
      if (group) process.kill(-child.pid, "SIGKILL");
      else spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
    }, limit);
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ ok: code === 0 && !timedOut, output });
    });
  });
}

const cwd = realpathSync.native(".");
for (const file of files) {
  file.original = readFileSync(file.path, "utf8");
  file.lines = file.original.split("\n");
  file.name = relative(cwd, realpathSync.native(file.path)).replaceAll("\\", "/");
}
const restore = () => files.forEach(({ path, original }) => writeFileSync(path, original));
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    restore();
    process.exit(2);
  });
}

const started = Date.now();
const baseline = await passes();
if (!baseline.ok) stop(`${baseline.output}\nthe tests fail before anything is broken, so fix them first`);
limit = Math.max(5_000, (Date.now() - started) * 4);

let tried = 0;
let gaps = 0;
/** Whether the tests notice when lines[first..last) become `replacement`. */
async function noticed(file, first, last, replacement) {
  tried += 1;
  writeFileSync(file.path, [...file.lines.slice(0, first), ...replacement, ...file.lines.slice(last)].join("\n"));
  const { ok } = await passes();
  writeFileSync(file.path, file.original);
  if (ok) gaps += 1;
  return !ok;
}

async function check(file, start, end) {
  for (const { first, last } of blocksIn(file.lines, start, end)) {
    const line = file.lines[first];
    const at = `${file.name}:${first + 1}${last > first + 1 ? `-${last}` : ""}`;
    if (!(await noticed(file, first, last, []))) {
      console.log(`${at}  can be taken out\n    ${line.trim().slice(0, 160)}`);
      continue;
    }
    for (const [from, to] of FLIPS) {
      for (const match of line.matchAll(from)) {
        const flipped = typeof to === "string" ? to : to(match[0]);
        const broken = line.slice(0, match.index) + flipped + line.slice(match.index + match[0].length);
        if (!(await noticed(file, first, first + 1, [broken]))) console.log(`${file.name}:${first + 1}  can become\n    ${broken.trim().slice(0, 160)}`);
      }
    }
    if (last > first + 1) await check(file, first + 1, last);
  }
}

try {
  for (const file of files) for (const [start, end] of file.ranges) await check(file, start, Math.min(end, file.lines.length));
  if (!(await passes()).ok) stop("the tests now fail on the untouched code, so they are flaky and nothing above can be trusted");
} finally {
  restore();
}
console.log(gaps === 0 ? `The tests noticed all ${tried} breaks.` : `\n${gaps} of ${tried} breaks went unnoticed. The files are back as they were.`);
process.exit(gaps === 0 ? 0 : 1);
