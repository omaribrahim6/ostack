import assert from 'node:assert/strict';
import { findThreadSearchOccurrences as find } from './module.ts';

const lengths = [];
// Greek ά stored as alpha with oxia (U+1F71) looks identical to alpha with tonos (U+03AC).
const offsets = find('\u03c4\u1f71\u03be\u03b7', '\u03c4\u03ac\u03be\u03b7', lengths);
assert.deepEqual({ offsets, lengths }, { offsets: [0], lengths: [4] });
