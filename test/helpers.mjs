import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const SKILLS = join(import.meta.dirname, "..", "skills");

export function folder(files) {
  const cwd = mkdtempSync(join(tmpdir(), "ostack-test-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  }
  return cwd;
}

export function git(cwd, ...args) {
  const identity = ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.hooksPath=/dev/null"];
  const run = spawnSync("git", [...identity, ...args], { cwd, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout;
}

// `node --test` always exits 0 when it thinks it runs inside another one.
const { NODE_TEST_CONTEXT: _, ...env } = process.env;

/** Runs a skill's script. Async, so tests in one file can run side by side. */
export function script(path, args, cwd) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [join(SKILLS, path), ...args], { cwd, env });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("close", (status) => done({ status, output }));
  });
}
