import assert from "node:assert/strict";
import { test } from "node:test";
import { folder, script } from "./helpers.mjs";

const code = ["import x from 'x';", "", "export const TTL = 60_000;", ...Array(20).fill("// filler"), "const LIMIT = 5;", ""].join("\n");
const check = (report, files) => {
  const cwd = folder({ "src/a.ts": code, "src/b c.ts": "ok\n", "report.md": report, ...(files && { "files.txt": files }) });
  return script("ostack/scripts/check-quotes.mjs", [...(files ? ["--files", "files.txt"] : []), "report.md"], cwd);
};

test("true quotes pass, with loose spacing and a line number that is slightly off", async () => {
  const run = await check("It lasts a minute.\n> src/a.ts:3 | export const TTL =   60_000;\n  - > src/a.ts:22 | const LIMIT = 5;\n");
  assert.equal(run.status, 0, run.output);
  assert.match(run.output, /2 of 2 quotes match/);
});

test("Windows line endings and backticks do not break a true quote", async () => {
  assert.equal((await check("> `src/a.ts:3` | `export const TTL = 60_000;`\r\n")).status, 0);
});

for (const [name, quote, why] of [
  ["invented code", "src/a.ts:3 | export const TTL = 90_000;", /not in the file/],
  ["a missing file", "src/z.ts:3 | export const TTL = 60_000;", /no such file/],
  ["a wrong line", "src/a.ts:3 | const LIMIT = 5;", /it is at 24/],
  ["a file outside the repo", "../../etc/hosts:1 | localhost", /no such file/],
  ["a quote too short to mean anything", "src/a.ts:3 | ex", /too short/],
]) {
  test(`fails on ${name}`, async () => {
    const run = await check(`> src/a.ts:3 | export const TTL = 60_000;\n> ${quote}\n`);
    assert.equal(run.status, 1);
    assert.match(run.output, why);
    assert.match(run.output, /1 of 2 quotes match/);
  });
}

test("prints the claim with the code around its quote, once", async () => {
  const run = await check("It lasts a minute.\n> src/a.ts:3 | TTL = 60_000\nReally.\n> src/a.ts:3 | TTL = 60_000\n");
  assert.match(run.output, /It lasts a minute\.\n {2}src\/a\.ts:3\n {3}1 {2}import x from 'x';/);
  assert.equal(run.output.match(/export const TTL/g).length, 1);
  assert.equal(run.output.match(/src\/a\.ts:3/g).length, 1);
});

test("a short quote passes when it is the whole line", async () => {
  assert.equal((await check("> src/b c.ts:1 | ok\n")).status, 0);
  assert.equal((await check("> src/b c.ts:2 | ok\n")).status, 1);
});

test("a report with no quotes fails", async () => {
  assert.equal((await check("It works great, trust me.\n")).status, 1);
});

test("names the files no report covers", async () => {
  const run = await check("Wrong.\n> src/a.ts:3 | export const TTL = 60_000;\n", "src/a.ts\r\nsrc/b c.ts\r\n");
  assert.equal(run.status, 1);
  assert.match(run.output, /1 of 2 files covered\n {2}NOT COVERED src\/b c\.ts/);
});

test("a clean line covers a file, and an all clean report passes", async () => {
  const run = await check("clean: src/a.ts\n- clean: `./src/b c.ts`\n", "src/a.ts\nsrc/b c.ts\n");
  assert.equal(run.status, 0, run.output);
  assert.match(run.output, /2 of 2 files covered/);
});

test("a bad quote does not cover its file", async () => {
  assert.match((await check("> src/a.ts:3 | made up line\n", "src/a.ts\n")).output, /0 of 1 files covered/);
});
