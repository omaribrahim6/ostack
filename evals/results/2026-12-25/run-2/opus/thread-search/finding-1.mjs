import assert from 'node:assert/strict';
import { findThreadSearchOccurrences as find } from './module.ts';

const lengths = [];
// One text mixes both encodings: the first é is decomposed, the second composed.
const offsets = find('my re\u0301sum\u00e9', 'r\u00e9sum\u00e9', lengths);
assert.deepEqual({ offsets, lengths }, { offsets: [3], lengths: [7] });
