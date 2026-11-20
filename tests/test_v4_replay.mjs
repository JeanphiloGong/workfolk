import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Journal } from '../src/workfolk/journal.ts';
import { replay } from '../src/workfolk/replay.ts';
import { initialState, World } from '../src/workfolk/world.ts';

const state = initialState('v4-test');
const world = new World(state);
world.registerAgent({ id: 'a', name: 'A', capabilities: ['source-reading'], controller: 'scripted', status: 'idle', currentActivityId: null });
const initial = world.snapshot();
const directory = await mkdtemp(join(tmpdir(), 'workfolk-replay-'));
const path = join(directory, 'episode.jsonl');
const journal = new Journal(path);
await journal.create(initial);

const actions = [
  { kind: 'propose_activity', activity: { id: 'activity-1', goalId: 'goal-1', kind: 'source-reading', proposedBy: 'a', ownerId: 'a' } },
  { kind: 'start_execution', activityId: 'activity-1', executionId: 'execution-1', toolId: 'fake' },
  { kind: 'publish_artifact', activityId: 'activity-1', executionId: 'execution-1', artifact: { id: 'artifact-1', kind: 'briefing', body: 'facts' } },
  { kind: 'complete_activity', activityId: 'activity-1' },
];
for (const action of actions) await journal.append(world.dispatch(action));

const replayed = await replay(path);
assert.deepEqual(replayed.artifacts, world.snapshot().artifacts);
assert.deepEqual(replayed.events.map(event => event.type), world.snapshot().events.map(event => event.type));
assert.equal(replayed.revision, world.snapshot().revision);
console.log('V4 deterministic replay passed');
