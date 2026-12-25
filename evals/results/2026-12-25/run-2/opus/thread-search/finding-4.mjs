import assert from 'node:assert/strict';
import { findThreadSearchOccurrences as find } from './module.ts';

const lengths = [];
// "istanbul" finds composed "İstanbul", so it must find the decomposed spelling too.
assert.deepEqual(find('\u0130stanbul', 'istanbul'), [0]);
const offsets = find('I\u0307stanbul', 'istanbul', lengths);
assert.deepEqual({ offsets, lengths }, { offsets: [0], lengths: [9] });
