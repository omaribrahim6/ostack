import assert from 'node:assert/strict';
import { findThreadSearchOccurrences as find } from './module.ts';

const lengths = [];
// Vietnamese ế stored as ê + acute (Windows-1258 style): neither fully composed nor fully decomposed.
const offsets = find('ti\u00ea\u0301ng Vi\u1ec7t', 'ti\u1ebfng', lengths);
assert.deepEqual({ offsets, lengths }, { offsets: [0], lengths: [6] });
