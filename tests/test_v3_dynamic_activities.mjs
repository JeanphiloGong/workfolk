import assert from 'node:assert/strict';
import { SupervisorController } from '../src/workfolk/activities.ts';
import { initialState, World } from '../src/workfolk/world.ts';

const world = new World(initialState('v3-test'));
for (const [id, capabilities] of [['researcher', ['source-reading']], ['writer', ['writing']], ['supervisor', ['planning']]]) {
  world.registerAgent({ id, name: id, capabilities, controller: id === 'supervisor' ? 'supervisor' : 'scripted', status: 'idle', currentActivityId: null });
}

world.dispatch({ kind: 'propose_activity', activity: { id: 'research', goalId: 'goal-1', kind: 'source-reading', proposedBy: 'researcher', ownerId: 'researcher' } });
world.dispatch({ kind: 'propose_activity', activity: { id: 'independent', goalId: 'goal-1', kind: 'tool-maintenance', proposedBy: 'writer', ownerId: 'writer' } });
world.dispatch({
  kind: 'start_execution',
  activityId: 'research',
  executionId: 'research-execution',
  toolId: 'fake',
});
world.dispatch({
  kind: 'publish_artifact',
  activityId: 'research',
  executionId: 'research-execution',
  artifact: { id: 'briefing-1', kind: 'briefing', body: 'facts' },
});
world.dispatch({ kind: 'complete_activity', activityId: 'research' });

const supervisor = new SupervisorController('supervisor');
const consumer = supervisor.proposeConsumer(world.snapshot(), 'briefing-1', 'write-1', 'writer');
world.dispatch({ kind: 'propose_activity', activity: consumer });
assert.equal(world.snapshot().activities['write-1'].status, 'ready');
assert.equal(world.snapshot().activities.independent.status, 'ready');

const events = world.snapshot().events.map(event => event.type);
assert.ok(events.includes('activity_proposed'));
assert.equal(world.snapshot().activities['write-1'].inputArtifactIds[0], 'briefing-1');
console.log('V3 dynamic activity routing passed');
