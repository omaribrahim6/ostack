import assert from 'node:assert/strict';
import { findThreadSearchOccurrences as find } from './module.ts';

const lengths = [];
// "ALİ" in decomposed text is 4 code units: A, L, I, combining dot.
const offsets = find('ALI\u0307 geldi', 'AL\u0130', lengths);
assert.deepEqual({ offsets, lengths }, { offsets: [0], lengths: [4] });
