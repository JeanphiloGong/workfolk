import type { ActivityDraft, WorldState } from './model.ts';

export function consumerActivity(
  id: string,
  goalId: string,
  proposedBy: string,
  ownerId: string,
  inputArtifactIds: string[],
): ActivityDraft {
  return {
    id,
    goalId,
    kind: 'consume-briefing',
    proposedBy,
    ownerId,
    requiredCapabilities: ['writing'],
    inputArtifactIds,
  };
}

export class SupervisorController {
  readonly agentId: string;

  constructor(agentId: string) {
    this.agentId = agentId;
  }

  proposeConsumer(snapshot: WorldState, artifactId: string, activityId: string, ownerId: string): ActivityDraft {
    const artifact = snapshot.artifacts[artifactId];
    if (!artifact) throw new Error(`unknown artifact: ${artifactId}`);
    const goal = snapshot.goals[artifact.activityId ? snapshot.activities[artifact.activityId].goalId : ''];
    if (!goal) throw new Error('artifact has no goal');
    return consumerActivity(activityId, goal.id, this.agentId, ownerId, [artifactId]);
  }
}
