// A finding counts when its repro fails on the buggy code and passes on the merged fix.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const CASES = join(import.meta.dirname, "cases");

function passes(caseName, version, repro) {
  const dir = mkdtempSync(join(tmpdir(), "ostack-grade-"));
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "package.json"), '{"type":"module"}');
    copyFileSync(join(CASES, caseName, `${version}.ts`), join(dir, "module.ts"));
    copyFileSync(repro, join(dir, "repro.mjs"));
    return spawnSync(process.execPath, ["repro.mjs"], { cwd: dir, timeout: 20_000 }).status === 0;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** "caught": the known bug. "other": fails on the fix too. "disproved": passes on the buggy code. */
export function grade(caseName, repro) {
  if (passes(caseName, "buggy", repro)) return "disproved";
  return passes(caseName, "fixed", repro) ? "caught" : "other";
}
