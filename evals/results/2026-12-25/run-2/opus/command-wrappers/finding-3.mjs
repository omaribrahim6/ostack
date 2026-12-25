import assert from 'node:assert/strict';
import { programIndex } from './module.ts';

// GNU env treats any operand containing = as an assignment, not only shell identifiers.
assert.equal(programIndex(['env', 'my-var=1', 'python3', '-c', 'x']), 2);
assert.equal(programIndex(['env', 'a.b=1', 'python3', '-c', 'x']), 2);
