import assert from 'node:assert/strict';
import { programIndex } from './module.ts';

// bash: exec [-cl] [-a name]; the flags can be clustered, so -la takes the next word.
assert.equal(programIndex(['exec', '-la', 'foo', 'python3', '-c', 'x']), 3);
