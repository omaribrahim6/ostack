import assert from 'node:assert/strict';
import { programIndex } from './module.ts';

// Assignments before the program are skipped, with or without a wrapper.
assert.equal(programIndex(['FOO=1', 'python3', '-c', 'x']), 1);
assert.equal(programIndex(['FOO=1', 'sudo', '-u', 'bob', 'python3']), 4);
