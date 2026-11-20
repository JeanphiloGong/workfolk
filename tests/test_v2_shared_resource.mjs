import assert from 'node:assert/strict';
import { exclusiveResource } from '../src/workfolk/resources.ts';
import { initialState, World } from '../src/workfolk/world.ts';

const world = new World(initialState('v2-test'));
for (const id of ['a', 'b']) {
  world.registerAgent({
    id,
    name: id,
    capabilities: ['source-reading'],
    controller: 'scripted',
    status: 'idle',
    currentActivityId: null,
  });
}
world.registerResource(exclusiveResource('browser-1', 'browser'));

world.dispatch({ kind: 'propose_activity', activity: { id: 'activity-a', goalId: 'goal-1', kind: 'source-reading', proposedBy: 'a', ownerId: 'a' } });
world.dispatch({ kind: 'propose_activity', activity: { id: 'activity-b', goalId: 'goal-1', kind: 'source-reading', proposedBy: 'b', ownerId: 'b' } });
world.dispatch({ kind: 'reserve_resource', activityId: 'activity-a', resourceId: 'browser-1' });
const blocked = world.dispatch({ kind: 'reserve_resource', activityId: 'activity-b', resourceId: 'browser-1' });

assert.equal(blocked.events[0].type, 'resource_unavailable');
assert.equal(world.snapshot().activities['activity-b'].status, 'waiting');

world.dispatch({ kind: 'start_execution', activityId: 'activity-a', executionId: 'execution-a', toolId: 'fake' });
world.dispatch({
  kind: 'publish_artifact',
  activityId: 'activity-a',
  executionId: 'execution-a',
  artifact: { id: 'artifact-a', kind: 'briefing', body: 'A completed its work.' },
});
world.dispatch({ kind: 'complete_activity', activityId: 'activity-a' });
world.dispatch({ kind: 'release_resource', activityId: 'activity-a', resourceId: 'browser-1' });
world.dispatch({ kind: 'reserve_resource', activityId: 'activity-b', resourceId: 'browser-1' });

assert.equal(world.snapshot().activities['activity-b'].status, 'ready');
assert.deepEqual(world.snapshot().resources['browser-1'].reservedBy, ['activity-b']);
console.log('V2 shared-resource coordination passed');
