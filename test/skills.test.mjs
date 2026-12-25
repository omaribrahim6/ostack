import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { SKILLS } from "./helpers.mjs";

const skills = readdirSync(SKILLS);
const readme = readFileSync(join(SKILLS, "..", "README.md"), "utf8");

for (const name of skills) {
  const text = readFileSync(join(SKILLS, name, "SKILL.md"), "utf8");

  test(`${name}: the name matches its folder and the description says when to use it`, () => {
    assert.equal(text.match(/^name: (.+)$/m)?.[1], name);
    assert.match(text.match(/^description: (.+)$/m)?.[1] ?? "", /Use for /);
  });

  test(`${name}: every file it points to exists`, () => {
    const paths = [
      ...[...text.matchAll(/<this folder>\/([\w./-]+)/g)].map((match) => join(name, match[1])),
      ...[...text.matchAll(/`\.\.\/([\w./-]+)`/g)].map((match) => match[1]),
    ];
    for (const path of paths) assert.ok(existsSync(join(SKILLS, path)), path);
  });

  test(`${name}: is under 900 tokens`, () => {
    assert.ok(text.length / 4 < 900, `${Math.round(text.length / 4)} tokens`);
  });

  test(`${name}: is in the README`, () => {
    assert.ok(readme.includes(`\`${name}\``));
  });
}
