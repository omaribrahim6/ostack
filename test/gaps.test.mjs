import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { folder, git, script } from "./helpers.mjs";

const gaps = (cwd, command, ...rest) => script("cover/scripts/gaps.mjs", ["--test", command, ...rest], cwd);
const PRICE = `export function price(items, discount = 0) {
  const total = items.reduce((sum, item) => sum + item.cost, 0);
  if (discount > total) {
    return 0;
  }
  return total - discount;
}
`;
const testOf = (...lines) => `import assert from "node:assert/strict";\nimport { price } from "./price.mjs";\n${lines.join("\n")}\n`;
const WEAK = testOf("assert.equal(price([{ cost: 5 }], 2), 3);");

describe("gaps", { concurrency: true }, () => {
  test("names what the tests do not check, and restores the file", async () => {
    const cwd = folder({ "price.mjs": PRICE, "t.mjs": WEAK });
    const run = await gaps(cwd, "node t.mjs", "price.mjs");
    assert.equal(run.status, 1, run.output);
    assert.match(run.output, /price\.mjs:3-5 {2}can be taken out\n {4}if \(discount > total\) \{/);
    assert.match(run.output, /price\.mjs:1 {2}can become\n {4}export function price\(items, discount = 1\)/);
    assert.doesNotMatch(run.output, /return total - discount/);
    assert.equal(readFileSync(join(cwd, "price.mjs"), "utf8"), PRICE);
  });

  test("passes when the tests check everything", async () => {
    const cwd = folder({
      "price.mjs": PRICE.replace("discount > total", "total < discount - 1"),
      "t.mjs": testOf("assert.equal(price([{ cost: 5 }]), 5);", "assert.equal(price([{ cost: 5 }], 6), -1);", "assert.equal(price([{ cost: 5 }], 7), 0);"),
    });
    const run = await gaps(cwd, "node t.mjs", "price.mjs");
    assert.equal(run.status, 0, run.output);
    assert.match(run.output, /The tests noticed all \d+ breaks/);
  });

  test("checks only the lines a branch changed, with the brace git credits to the old code", async () => {
    const main = "export function price(items) {\n  if (items === null) return 0;\n  return items.length;\n}\n";
    const cwd = folder({ "price.mjs": main, "readme.md": "a\n", "t.mjs": testOf("assert.equal(price([1]), 1);") });
    git(cwd, "init", "-q", "-b", "main");
    git(cwd, "add", ".");
    git(cwd, "commit", "-qm", "main");
    git(cwd, "checkout", "-qb", "feature");
    writeFileSync(join(cwd, "price.mjs"), `${main}\nexport function label(items) {\n  return String(price(items));\n}\n`);
    writeFileSync(join(cwd, "readme.md"), "b\n");
    git(cwd, "commit", "-qam", "feature");
    const run = await gaps(cwd, "node t.mjs");
    assert.equal(run.output, "price.mjs:6-8  can be taken out\n    export function label(items) {\n\n1 of 1 breaks went unnoticed. The files are back as they were.\n");
  });

  test("works on Python and Windows line endings", async () => {
    const code = "def area(w, h):\n    if w < 0:\n        raise ValueError(w)\n    return w * h\n".replaceAll("\n", "\r\n");
    const cwd = folder({ "area.py": code, "check.py": "from area import area\nassert area(2, 3) == 6\n" });
    const run = await gaps(cwd, `${process.platform === "win32" ? "python" : "python3"} -B check.py`, "area.py");
    assert.match(run.output, /^area\.py:2-3 {2}can be taken out\n {4}if w < 0:\n/);
    assert.equal(readFileSync(join(cwd, "area.py"), "utf8"), code);
  });

  test("counts a break that makes the tests hang as noticed", async () => {
    const cwd = folder({
      "price.mjs": "export function price(n) {\n  let i = 0;\n  while (i !== n) {\n    i += 1;\n  }\n  return i;\n}\n",
      "t.mjs": testOf("assert.equal(price(3), 3);"),
    });
    const run = await gaps(cwd, "node t.mjs", "price.mjs");
    assert.doesNotMatch(run.output, /i \+= 1/);
  });

  test("stops on failing tests, no command, no such file, and no repo", async () => {
    const cwd = folder({ "price.mjs": PRICE, "t.mjs": WEAK });
    const failing = await gaps(cwd, "node -e process.exit(3)", "price.mjs");
    assert.equal(failing.status, 2);
    assert.match(failing.output, /fail before anything is broken/);
    assert.equal((await gaps(cwd, "node t.mjs", "nope.mjs")).status, 2);
    assert.equal((await gaps(cwd, "node t.mjs")).status, 2);
    assert.equal((await script("cover/scripts/gaps.mjs", ["price.mjs"], cwd)).status, 2);
  });
});
