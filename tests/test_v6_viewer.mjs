import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { frameAt, nextIndex } from '../viewer/replay-state.js';

const replay = JSON.parse(await readFile(new URL('../viewer/sample-replay.json', import.meta.url), 'utf8'));
assert.equal(frameAt(replay, -1).tick, 0);
assert.equal(frameAt(replay, 99).tick, 2);
assert.equal(nextIndex(replay, 0), 1);
assert.equal(nextIndex(replay, 2), 2);
console.log('V6 replay viewer state passed');
