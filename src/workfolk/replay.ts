import { Journal, type JournalTransition } from './journal.ts';
import type { WorldState } from './model.ts';
import { World } from './world.ts';

export async function replay(path: string): Promise<WorldState> {
  const records = await new Journal(path).records();
  const header = records[0];
  if (header.recordType !== 'header') throw new Error('journal must start with a header');
  const world = new World(header.initialState);
  for (const record of records.slice(1)) {
    const transition = record as JournalTransition;
    const result = world.dispatch(transition.action);
    if (result.revision !== transition.revision) throw new Error(`revision mismatch at ${transition.revision}`);
    if (result.events.map(event => event.type).join(',') !== transition.eventTypes.join(',')) throw new Error(`event mismatch at ${transition.revision}`);
    if (result.stateSha256 !== transition.stateSha256) throw new Error(`state hash mismatch at ${transition.revision}`);
  }
  return world.snapshot();
}
