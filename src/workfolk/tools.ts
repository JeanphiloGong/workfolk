import type { Tool, ToolResult } from './model.ts';

export class DeterministicSourceTool implements Tool<{ source: string }> {
  readonly id = 'source-reader';

  async run(input: { source: string }): Promise<ToolResult> {
    if (!input.source.trim()) throw new Error('source is empty');
    return { kind: 'briefing', body: `Facts from supplied source:\n${input.source.trim()}` };
  }
}
