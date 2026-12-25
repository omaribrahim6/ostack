import assert from 'node:assert/strict';
import { programIndex } from './module.ts';

// GNU env (coreutils 9.5+): -a, --argv0=ARG takes a value.
assert.equal(programIndex(['env', '-a', 'foo', 'python3', '-c', 'x']), 3);
assert.equal(programIndex(['env', '--argv0', 'foo', 'python3', '-c', 'x']), 3);
