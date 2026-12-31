import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const script = join(import.meta.dirname, "..", "skills", "ostack", "scripts", "tests-fail-on-main").replaceAll("\\", "/");
const bash = process.platform === "win32" ? "C:/Program Files/Git/bin/bash.exe" : "bash";

function repoWithFix(testBody) {
  const cwd = mkdtempSync(join(tmpdir(), "ostack-repo-"));
  const git = (...args) =>
    assert.equal(spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.hooksPath=/dev/null", ...args], { cwd }).status, 0);
  git("init", "-q", "-b", "main");
  writeFileSync(join(cwd, "add.js"), "module.exports = (a, b) => a - b;\n");
  git("add", ".");
  git("commit", "-qm", "bug");
  git("checkout", "-qb", "fix");
  writeFileSync(join(cwd, "add.js"), "module.exports = (a, b) => a + b;\n");
  writeFileSync(join(cwd, "add.test.js"), testBody);
  return cwd;
}
const run = (cwd, ...command) => spawnSync(bash, [script, "--", ...(command.length ? command : ["node", "add.test.js"])], { cwd }).status;

test("exit 0 when the new test fails without the fix", () => {
  assert.equal(run(repoWithFix('require("assert").equal(require("./add.js")(2, 2), 4);\n')), 0);
});

test("exit 1 when the new test passes without the fix", () => {
  assert.equal(run(repoWithFix('require("assert").equal(require("./add.js")(0, 0), 0);\n')), 1);
});

test("exit 2 when the test command does not exist", () => {
  assert.equal(run(repoWithFix('require("assert").equal(require("./add.js")(2, 2), 4);\n'), "not-a-test-runner"), 2);
});

test("exit 2 when the tests do not pass on the branch either", () => {
  assert.equal(run(repoWithFix('require("assert").equal(require("./add.js")(2, 2), 5);\n')), 2);
});

test("exit 2 when the test runner finds no tests", () => {
  assert.equal(run(repoWithFix(""), "node", "-e", "process.exit(5)"), 2);
});
