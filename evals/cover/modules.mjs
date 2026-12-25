import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { t3code, tempDir } from "../agents.mjs";

const PATHS = {
  semver: "packages/shared/src/semver",
  hostClassification: "packages/shared/src/hostClassification",
  IgnorePatterns: "apps/server/src/workspace/IgnorePatterns",
  wslPaths: "apps/web/src/wslPaths",
};
export const MODULES = Object.keys(PATHS);

const { NODE_TEST_CONTEXT: _, ...env } = process.env;
export const testsPass = (dir, args = []) =>
  new Promise((done) => spawn("node", ["--test", ...args], { cwd: dir, env, timeout: 60_000, stdio: "ignore" }).on("close", (code) => done(code === 0)));

/** A project with the four modules and no tests. */
export function project(name = "cover") {
  const dir = tempDir(name);
  const repo = t3code();
  mkdirSync(join(dir, "src"));
  writeFileSync(join(dir, "package.json"), '{ "name": "app", "private": true, "type": "module" }\n');
  for (const module of MODULES) writeFileSync(join(dir, "src", `${module}.ts`), read(repo, `${PATHS[module]}.ts`));
  return dir;
}

/** Adds T3 Code's own tests for the modules, which decide what counts as a bug. */
export function addOwnTests(dir) {
  const repo = t3code();
  copyFileSync(join(import.meta.dirname, "expect.mjs"), join(dir, "src", "expect.mjs"));
  for (const module of MODULES) {
    const text = read(repo, `${PATHS[module]}.test.ts`)
      .replace(/"(vite-plus\/test|@effect\/vitest)"/, '"./expect.mjs"')
      .replace('"./wslPaths"', '"./wslPaths.ts"');
    writeFileSync(join(dir, "src", `${module}.test.ts`), text);
  }
}

const read = (repo, path) => readFileSync(join(repo, path), "utf8").replaceAll("\r\n", "\n");
