import { Agent } from '@earendil-works/pi-agent-core';
import type { AgentOptions } from '@earendil-works/pi-agent-core';
import type { ActivityDraft, WorldState } from './model.ts';

type PiModel = NonNullable<AgentOptions['initialState']>['model'];
type PiStream = AgentOptions['streamFn'];
type Ask = (instruction: string, payload: unknown) => Promise<string>;

export class PiController {
  private readonly askOverride: Ask | null;
  private readonly model: PiModel | null;
  private readonly stream: PiStream | null;

  constructor(options: { ask?: Ask; model?: PiModel; stream?: PiStream }) {
    this.askOverride = options.ask ?? null;
    this.model = options.model ?? null;
    this.stream = options.stream ?? null;
    if (!this.askOverride && (!this.model || !this.stream)) throw new Error('PiController requires model and stream');
  }

  async proposeActivity(snapshot: WorldState, agentId: string): Promise<ActivityDraft> {
    const text = await this.ask(
      'Return JSON with id, goalId, kind, proposedBy, ownerId, and inputArtifactIds. Choose one activity for this Agent from the supplied world snapshot.',
      { agentId, snapshot },
    );
    const data = JSON.parse(text) as Partial<ActivityDraft>;
    if (typeof data.id !== 'string' || typeof data.goalId !== 'string' || typeof data.kind !== 'string' || data.proposedBy !== agentId || data.ownerId !== agentId) {
      throw new Error('Pi returned an invalid activity proposal');
    }
    return {
      id: data.id,
      goalId: data.goalId,
      kind: data.kind,
      proposedBy: agentId,
      ownerId: agentId,
      requiredCapabilities: data.requiredCapabilities ?? [],
      inputArtifactIds: data.inputArtifactIds ?? [],
      resourceIds: data.resourceIds ?? [],
    };
  }

  private async ask(instruction: string, payload: unknown): Promise<string> {
    if (this.askOverride) return this.askOverride(instruction, payload);
    const agent = new Agent({
      initialState: {
        model: this.model!,
        tools: [],
        systemPrompt: 'Use only the supplied world snapshot. Do not modify the world directly. ' + instruction,
      },
      streamFn: this.stream!,
    });
    await agent.prompt(JSON.stringify(payload));
    const message = agent.state.messages.findLast(item => item.role === 'assistant');
    if (!message || message.role !== 'assistant') throw new Error('Pi returned no assistant message');
    if (message.stopReason === 'error' || message.stopReason === 'aborted') throw new Error(message.errorMessage ?? message.stopReason);
    const text = message.content.filter(block => block.type === 'text').map(block => block.text).join('');
    if (!text.trim()) throw new Error('Pi returned no text');
    return text;
  }
}
