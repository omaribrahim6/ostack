import assert from "node:assert/strict";
import { programIndex } from "./module.ts";
for (const command of ["env -a custom python3", "env --argv0 custom python3", "env -ia custom python3"]) {
  assert.equal(programIndex(command.split(" ")), 3, command);
}
