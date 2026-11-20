import assert from 'node:assert/strict';
import { AgentRunner, ScriptedResearchController } from '../src/workfolk/agents.ts';
import { DeterministicSourceTool } from '../src/workfolk/tools.ts';
import { initialState, World } from '../src/workfolk/world.ts';

const world = new World(initialState('v1-test'));
world.registerAgent({
  id: 'researcher',
  name: 'Researcher',
  capabilities: ['source-reading'],
  controller: 'scripted',
  status: 'idle',
  currentActivityId: null,
});

const runner = new AgentRunner(world, 'researcher', new ScriptedResearchController(), new DeterministicSourceTool());
const artifactId = await runner.run({ source: 'The world stores shared facts.' });
const state = world.snapshot();

assert.equal(state.artifacts[artifactId].body, 'Facts from supplied source:\nThe world stores shared facts.');
assert.equal(state.activities['researcher-activity-1'].status, 'completed');
assert.deepEqual(state.events.map(event => event.type), [
  'activity_proposed',
  'execution_started',
  'artifact_published',
  'activity_completed',
]);
assert.equal(state.agents.researcher.status, 'idle');
console.log('V1 single-agent execution passed');
