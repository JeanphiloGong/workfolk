import type { Tool } from './model.ts';
import { PiController } from './pi-controller.ts';
import { World } from './world.ts';

export class PiActivityRunner<Input> {
  private readonly world: World;
  private readonly agentId: string;
  private readonly controller: PiController;
  private readonly tool: Tool<Input>;

  constructor(world: World, agentId: string, controller: PiController, tool: Tool<Input>) {
    this.world = world;
    this.agentId = agentId;
    this.controller = controller;
    this.tool = tool;
  }

  async run(input: Input): Promise<string> {
    const draft = await this.controller.proposeActivity(this.world.snapshot(), this.agentId);
    this.world.dispatch({ kind: 'propose_activity', activity: draft });
    const executionId = `${draft.id}-execution-1`;
    this.world.dispatch({ kind: 'start_execution', activityId: draft.id, executionId, toolId: this.tool.id });
    try {
      const result = await this.tool.run(input);
      this.world.dispatch({ kind: 'publish_artifact', activityId: draft.id, executionId, artifact: { id: `${draft.id}-artifact-1`, kind: result.kind, body: result.body } });
      this.world.dispatch({ kind: 'complete_activity', activityId: draft.id });
      return `${draft.id}-artifact-1`;
    } catch (error) {
      this.world.dispatch({ kind: 'fail_execution', executionId, reason: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }
}
