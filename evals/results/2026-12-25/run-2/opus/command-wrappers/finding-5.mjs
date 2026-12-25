import assert from 'node:assert/strict';
import { programIndex } from './module.ts';

// GNU long options may be shortened to any unambiguous prefix.
assert.equal(programIndex(['timeout', '--sig', 'KILL', '5', 'python3', '-c', 'x']), 4);
assert.equal(programIndex(['nice', '--adj', '5', 'python3', '-c', 'x']), 3);
