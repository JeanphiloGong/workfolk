import assert from 'node:assert/strict';
import { PiActivityRunner } from '../src/workfolk/controllers.ts';
import { PiController } from '../src/workfolk/pi-controller.ts';
import { DeterministicSourceTool } from '../src/workfolk/tools.ts';
import { initialState, World } from '../src/workfolk/world.ts';

const world = new World(initialState('v5-test'));
world.registerAgent({ id: 'pi-agent', name: 'Pi Agent', capabilities: ['source-reading'], controller: 'pi', status: 'idle', currentActivityId: null });
const controller = new PiController({
  ask: async () => JSON.stringify({
    id: 'pi-activity-1',
    goalId: 'goal-1',
    kind: 'source-reading',
    proposedBy: 'pi-agent',
    ownerId: 'pi-agent',
    inputArtifactIds: [],
  }),
});
const runner = new PiActivityRunner(world, 'pi-agent', controller, new DeterministicSourceTool());
const artifactId = await runner.run({ source: 'Pi proposes an activity, while World applies the result.' });

assert.equal(world.snapshot().artifacts[artifactId].producerAgentId, 'pi-agent');
assert.equal(world.snapshot().executions['pi-activity-1-execution-1'].status, 'succeeded');
assert.equal(world.snapshot().activities['pi-activity-1'].status, 'completed');
console.log('V5 Pi controller and tool boundary passed');
