import assert from "node:assert/strict";
import { readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { CASES, grade } from "../evals/grade.mjs";

for (const name of readdirSync(CASES, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
  test(`${name}: the known repro fails on the bug and passes on the merged fix`, () => {
    assert.equal(grade(name, join(CASES, name, "known.mjs")), "caught");
  });
}

test("the grader rejects repros that prove nothing", () => {
  const dir = mkdtempSync(join(tmpdir(), "ostack-test-"));
  writeFileSync(join(dir, "always-passes.mjs"), "");
  writeFileSync(join(dir, "always-fails.mjs"), "process.exit(1)");
  assert.equal(grade("snooze", join(dir, "always-passes.mjs")), "disproved");
  assert.equal(grade("snooze", join(dir, "always-fails.mjs")), "other");
});
