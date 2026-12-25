import assert from 'node:assert/strict';
import { findThreadSearchOccurrences as find } from './module.ts';

const lengths = [];
// Hindi "बड़" inside "बड़ा". The query uses single-code ड़ (U+095C), the text uses ड + nukta.
assert.deepEqual(find('\u092c\u095c\u093e', '\u092c\u095c'), [0]);
assert.deepEqual(find('\u092c\u0921\u093c\u093e', '\u092c\u0921\u093c'), [0]);
const offsets = find('\u092c\u0921\u093c\u093e', '\u092c\u095c', lengths);
assert.deepEqual({ offsets, lengths }, { offsets: [0], lengths: [3] });
