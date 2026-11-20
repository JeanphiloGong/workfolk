import type { Resource } from './model.ts';

export function exclusiveResource(id: string, kind: string): Resource {
  return { id, kind, capacity: 1, reservedBy: [] };
}
