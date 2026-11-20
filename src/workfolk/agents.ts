import type { ActivityDraft, Tool, WorldState } from './model.ts';
import { World } from './world.ts';

export interface ActivityController {
  chooseActivity(snapshot: WorldState, agentId: string): ActivityDraft;
}

export class ScriptedResearchController implements ActivityController {
  chooseActivity(snapshot: WorldState, agentId: string): ActivityDraft {
    const goal = Object.values(snapshot.goals).find(item => item.status === 'open');
    if (!goal) throw new Error('no open goal');
    return {
      id: `${agentId}-activity-1`,
      goalId: goal.id,
      kind: 'source-reading',
      proposedBy: agentId,
      ownerId: agentId,
    };
  }
}

export class AgentRunner<Input> {
  readonly privateContext: Record<string, unknown> = {};
  private readonly world: World;
  private readonly agentId: string;
  private readonly controller: ActivityController;
  private readonly tool: Tool<Input>;

  constructor(world: World, agentId: string, controller: ActivityController, tool: Tool<Input>) {
    this.world = world;
    this.agentId = agentId;
    this.controller = controller;
    this.tool = tool;
  }

  async run(input: Input): Promise<string> {
    const draft = this.controller.chooseActivity(this.world.snapshot(), this.agentId);
    this.world.dispatch({ kind: 'propose_activity', activity: draft });
    const executionId = `${draft.id}-execution-1`;
    this.world.dispatch({ kind: 'start_execution', activityId: draft.id, executionId, toolId: this.tool.id });
    try {
      const result = await this.tool.run(input);
      this.world.dispatch({
        kind: 'publish_artifact',
        activityId: draft.id,
        executionId,
        artifact: { id: `${draft.id}-artifact-1`, kind: result.kind, body: result.body },
      });
      this.world.dispatch({ kind: 'complete_activity', activityId: draft.id });
      this.privateContext.lastArtifactId = `${draft.id}-artifact-1`;
      return `${draft.id}-artifact-1`;
    } catch (error) {
      this.world.dispatch({ kind: 'fail_execution', executionId, reason: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }
}
