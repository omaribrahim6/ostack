import assert from 'node:assert/strict';
import { findThreadSearchOccurrences as find } from './module.ts';

const lengths = [];
// H + macron below has no composed capital, but its lowercase is composed as U+1E96.
const offsets = find('happy \u1e96anukkah', 'H\u0331anukkah', lengths);
assert.deepEqual({ offsets, lengths }, { offsets: [6], lengths: [8] });
