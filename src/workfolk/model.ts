import { createHash } from 'node:crypto';

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type GoalStatus = 'open' | 'completed' | 'paused' | 'failed';
export type AgentStatus = 'idle' | 'deciding' | 'working' | 'waiting' | 'blocked' | 'offline';
export type ActivityStatus = 'proposed' | 'ready' | 'running' | 'waiting' | 'completed' | 'failed' | 'cancelled';
export type ExecutionStatus = 'running' | 'succeeded' | 'failed' | 'cancelled' | 'needs_inspection';

export interface Goal {
  id: string;
  title: string;
  acceptance: string;
  status: GoalStatus;
  budget: { maxExecutions: number; usedExecutions: number };
}

export interface AgentState {
  id: string;
  name: string;
  capabilities: string[];
  controller: 'human' | 'scripted' | 'supervisor' | 'pi';
  status: AgentStatus;
  currentActivityId: string | null;
}

export interface Activity {
  id: string;
  goalId: string;
  kind: string;
  proposedBy: string;
  ownerId: string | null;
  requiredCapabilities: string[];
  inputArtifactIds: string[];
  resourceIds: string[];
  status: ActivityStatus;
  blockedReason: string | null;
  resultArtifactIds: string[];
}

export interface Execution {
  id: string;
  activityId: string;
  agentId: string;
  status: ExecutionStatus;
  toolId: string | null;
  resultArtifactIds: string[];
  error: string | null;
}

export interface Resource {
  id: string;
  kind: string;
  capacity: number;
  reservedBy: string[];
}

export interface Artifact {
  id: string;
  version: number;
  kind: string;
  body: string;
  sha256: string;
  producerAgentId: string;
  activityId: string;
  inputArtifactIds: string[];
}

export interface Message {
  id: string;
  fromAgentId: string;
  toAgentId: string | null;
  body: string;
  consumed: boolean;
}

export interface WorldEvent {
  id: string;
  revision: number;
  type: string;
  actorId: string | null;
  activityId: string | null;
  executionId: string | null;
  artifactId: string | null;
  resourceId: string | null;
  details: { [key: string]: JsonValue };
}

export interface WorldState {
  worldId: string;
  revision: number;
  goals: Record<string, Goal>;
  agents: Record<string, AgentState>;
  activities: Record<string, Activity>;
  executions: Record<string, Execution>;
  resources: Record<string, Resource>;
  artifacts: Record<string, Artifact>;
  messages: Record<string, Message>;
  events: WorldEvent[];
}

export type ActivityDraft = {
  id: string;
  goalId: string;
  kind: string;
  proposedBy: string;
  ownerId: string;
  requiredCapabilities?: string[];
  inputArtifactIds?: string[];
  resourceIds?: string[];
};

export type ArtifactDraft = {
  id: string;
  kind: string;
  body: string;
};

export type Action =
  | { kind: 'propose_activity'; activity: ActivityDraft }
  | { kind: 'reserve_resource'; activityId: string; resourceId: string }
  | { kind: 'start_execution'; activityId: string; executionId: string; toolId?: string }
  | { kind: 'publish_artifact'; activityId: string; executionId: string; artifact: ArtifactDraft }
  | { kind: 'complete_activity'; activityId: string }
  | { kind: 'fail_execution'; executionId: string; reason: string }
  | { kind: 'wait'; activityId: string; reason: string }
  | { kind: 'release_resource'; activityId: string; resourceId: string }
  | { kind: 'reconcile' }
  | { kind: 'send_message'; id: string; fromAgentId: string; toAgentId: string | null; body: string };

export interface Transition {
  action: Action;
  revision: number;
  events: WorldEvent[];
  state: WorldState;
  stateSha256: string;
}

export interface ToolResult {
  kind: string;
  body: string;
}

export interface Tool<Input = unknown> {
  id: string;
  run(input: Input): Promise<ToolResult>;
}

export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value as Record<string, unknown>).sort().map(key => `${JSON.stringify(key)}:${stableJson((value as Record<string, unknown>)[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function stateSha256(state: WorldState): string {
  return createHash('sha256').update(stableJson(state)).digest('hex');
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}
