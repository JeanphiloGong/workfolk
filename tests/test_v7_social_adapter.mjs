import assert from 'node:assert/strict';
import { goalFromBrief, researchActivity, writingActivity } from '../src/workfolk/adapters/social-media.ts';

const brief = {
  id: 'brief-1',
  topic: 'agent coordination',
  audience: 'developers',
  sourceText: 'Shared world facts',
  acceptance: 'Keep the source limitations visible.',
};
const goal = goalFromBrief(brief);
const research = researchActivity(brief, 'researcher');
const writing = writingActivity(brief, 'writer', 'research-artifact-1');

assert.equal(goal.id, 'social-goal-brief-1');
assert.equal(research.goalId, goal.id);
assert.deepEqual(writing.inputArtifactIds, ['research-artifact-1']);
assert.equal(writing.kind, 'social-writing');
console.log('V7 social-media adapter passed');
