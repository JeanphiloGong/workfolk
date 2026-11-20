import { appendFile, readFile, writeFile } from 'node:fs/promises';
import type { Action, Transition, WorldState } from './model.ts';

export type JournalHeader = {
  recordType: 'header';
  replayVersion: 1;
  initialState: WorldState;
};

export type JournalTransition = {
  recordType: 'transition';
  revision: number;
  action: Action;
  eventTypes: string[];
  stateSha256: string;
};

export class Journal {
  readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  async create(initialState: WorldState): Promise<void> {
    const header: JournalHeader = { recordType: 'header', replayVersion: 1, initialState };
    await writeFile(this.path, `${JSON.stringify(header)}\n`, 'utf8');
  }

  async append(transition: Transition): Promise<void> {
    const record: JournalTransition = {
      recordType: 'transition',
      revision: transition.revision,
      action: transition.action,
      eventTypes: transition.events.map(event => event.type),
      stateSha256: transition.stateSha256,
    };
    await appendFile(this.path, `${JSON.stringify(record)}\n`, 'utf8');
  }

  async records(): Promise<Array<JournalHeader | JournalTransition>> {
    const lines = (await readFile(this.path, 'utf8')).split('\n').filter(Boolean);
    if (!lines.length) throw new Error('journal is empty');
    const records = lines.map(line => JSON.parse(line) as JournalHeader | JournalTransition);
    const header = records[0];
    if (header.recordType !== 'header' || header.replayVersion !== 1) throw new Error('unsupported journal header');
    return records;
  }
}
