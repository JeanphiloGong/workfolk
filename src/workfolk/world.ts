import {
  type Action,
  type Activity,
  type ActivityDraft,
  type Artifact,
  type Goal,
  type Resource,
  type Transition,
  type WorldEvent,
  type WorldState,
  clone,
  sha256,
  stateSha256,
} from './model.ts';

function event(
  revision: number,
  sequence: number,
  type: string,
  details: Record<string, string | number | boolean>,
  actorId: string | null = null,
  activityId: string | null = null,
  executionId: string | null = null,
  artifactId: string | null = null,
  resourceId: string | null = null,
): WorldEvent {
  return { id: `${revision}-${sequence}`, revision, type, actorId, activityId, executionId, artifactId, resourceId, details };
}

function emptyActivity(draft: ActivityDraft): Activity {
  return {
    id: draft.id,
    goalId: draft.goalId,
    kind: draft.kind,
    proposedBy: draft.proposedBy,
    ownerId: draft.ownerId,
    requiredCapabilities: [...(draft.requiredCapabilities ?? [])],
    inputArtifactIds: [...(draft.inputArtifactIds ?? [])],
    resourceIds: [...(draft.resourceIds ?? [])],
    status: 'ready',
    blockedReason: null,
    resultArtifactIds: [],
  };
}

export function initialState(worldId = 'workfolk-demo'): WorldState {
  const goal: Goal = {
    id: 'goal-1',
    title: 'Produce a short structured briefing',
    acceptance: 'The briefing must contain the supplied source facts.',
    status: 'open',
    budget: { maxExecutions: 10, usedExecutions: 0 },
  };
  return {
    worldId,
    revision: 0,
    goals: { [goal.id]: goal },
    agents: {},
    activities: {},
    executions: {},
    resources: {},
    artifacts: {},
    messages: {},
    events: [],
  };
}

export class World {
  private state: WorldState;

  constructor(state: WorldState = initialState()) {
    this.state = clone(state);
  }

  snapshot(): WorldState {
    return clone(this.state);
  }

  registerAgent(agent: WorldState['agents'][string]): void {
    if (this.state.agents[agent.id]) throw new Error(`agent already exists: ${agent.id}`);
    this.state.agents[agent.id] = clone(agent);
  }

  registerResource(resource: Resource): void {
    if (this.state.resources[resource.id]) throw new Error(`resource already exists: ${resource.id}`);
    this.state.resources[resource.id] = clone(resource);
  }

  dispatch(action: Action): Transition {
    const next = clone(this.state);
    const revision = next.revision + 1;
    const events: WorldEvent[] = [];
    const add = (...args: Parameters<typeof event>) => events.push(event(revision, events.length + 1, ...args));
    const reject = (reason: string, actorId: string | null = null, activityId: string | null = null) => {
      add('action_rejected', { reason }, actorId, activityId);
    };

    switch (action.kind) {
      case 'propose_activity': {
        const draft = action.activity;
        const goal = next.goals[draft.goalId];
        const agent = next.agents[draft.ownerId];
        if (!goal || goal.status !== 'open') return this.rejected(action, revision, 'goal is not open');
        if (!agent) return this.rejected(action, revision, 'owner agent does not exist');
        if (next.activities[draft.id]) return this.rejected(action, revision, 'activity already exists');
        const activity = emptyActivity(draft);
        const missingInputs = activity.inputArtifactIds.some(id => !next.artifacts[id]);
        if (missingInputs) {
          activity.status = 'waiting';
          activity.blockedReason = 'required artifact is missing';
        }
        next.activities[activity.id] = activity;
        next.agents[agent.id].currentActivityId = activity.id;
        next.agents[agent.id].status = activity.status === 'waiting' ? 'waiting' : 'deciding';
        add('activity_proposed', { kind: activity.kind }, agent.id, activity.id);
        break;
      }
      case 'reserve_resource': {
        const activity = next.activities[action.activityId];
        const resource = next.resources[action.resourceId];
        if (!activity || !resource) return this.rejected(action, revision, 'activity or resource does not exist');
        if (resource.reservedBy.length >= resource.capacity && !resource.reservedBy.includes(activity.id)) {
          activity.status = 'waiting';
          activity.blockedReason = `resource ${resource.id} is occupied`;
          if (activity.ownerId) next.agents[activity.ownerId].status = 'waiting';
          add('resource_unavailable', { reason: activity.blockedReason }, activity.ownerId, activity.id, null, null, null, resource.id);
          break;
        }
        if (!resource.reservedBy.includes(activity.id)) resource.reservedBy.push(activity.id);
        activity.resourceIds = [...new Set([...activity.resourceIds, resource.id])];
        if (activity.status === 'waiting' && !activity.blockedReason?.startsWith('required artifact')) {
          activity.status = 'ready';
          activity.blockedReason = null;
        }
        add('resource_reserved', { kind: resource.kind }, activity.ownerId, activity.id, null, null, null, resource.id);
        break;
      }
      case 'start_execution': {
        const activity = next.activities[action.activityId];
        if (!activity || !['ready', 'deciding'].includes(activity.status)) return this.rejected(action, revision, 'activity is not ready');
        if (!activity.ownerId || !next.agents[activity.ownerId]) return this.rejected(action, revision, 'activity has no owner', null, action.activityId);
        if (next.executions[action.executionId]) return this.rejected(action, revision, 'execution already exists', activity.ownerId, activity.id);
        const goal = next.goals[activity.goalId];
        if (!goal || goal.budget.usedExecutions >= goal.budget.maxExecutions) return this.rejected(action, revision, 'goal execution budget is exhausted', activity.ownerId, activity.id);
        goal.budget.usedExecutions += 1;
        activity.status = 'running';
        next.agents[activity.ownerId].status = 'working';
        next.agents[activity.ownerId].currentActivityId = activity.id;
        next.executions[action.executionId] = {
          id: action.executionId,
          activityId: activity.id,
          agentId: activity.ownerId,
          status: 'running',
          toolId: action.toolId ?? null,
          resultArtifactIds: [],
          error: null,
        };
        add('execution_started', { toolId: action.toolId ?? '' }, activity.ownerId, activity.id, action.executionId);
        break;
      }
      case 'publish_artifact': {
        const activity = next.activities[action.activityId];
        const execution = next.executions[action.executionId];
        if (!activity || !execution || execution.activityId !== activity.id || execution.status !== 'running') return this.rejected(action, revision, 'execution is not active', null, action.activityId, action.executionId);
        if (next.artifacts[action.artifact.id]) return this.rejected(action, revision, 'artifact already exists', execution.agentId, activity.id, execution.id);
        const priorVersions = Object.values(next.artifacts).filter(item => item.kind === action.artifact.kind && item.activityId === activity.id);
        const artifact: Artifact = {
          ...action.artifact,
          version: priorVersions.length + 1,
          sha256: sha256(`${action.artifact.kind}\n${action.artifact.body}`),
          producerAgentId: execution.agentId,
          activityId: activity.id,
          inputArtifactIds: [...activity.inputArtifactIds],
        };
        next.artifacts[artifact.id] = artifact;
        activity.resultArtifactIds.push(artifact.id);
        execution.resultArtifactIds.push(artifact.id);
        execution.status = 'succeeded';
        add('artifact_published', { kind: artifact.kind, version: artifact.version }, execution.agentId, activity.id, execution.id, artifact.id);
        break;
      }
      case 'complete_activity': {
        const activity = next.activities[action.activityId];
        if (!activity || activity.status !== 'running' || !activity.ownerId) return this.rejected(action, revision, 'activity is not running', null, action.activityId);
        const activeExecution = Object.values(next.executions).find(item => item.activityId === activity.id && item.status === 'running');
        if (activeExecution) return this.rejected(action, revision, 'activity still has a running execution', activity.ownerId, activity.id);
        activity.status = 'completed';
        activity.blockedReason = null;
        next.agents[activity.ownerId].status = 'idle';
        next.agents[activity.ownerId].currentActivityId = null;
        add('activity_completed', { resultCount: activity.resultArtifactIds.length }, activity.ownerId, activity.id);
        break;
      }
      case 'fail_execution': {
        const execution = next.executions[action.executionId];
        const activity = execution && next.activities[execution.activityId];
        if (!execution || !activity || execution.status !== 'running') return this.rejected(action, revision, 'execution is not active');
        execution.status = 'failed';
        execution.error = action.reason;
        activity.status = 'failed';
        activity.blockedReason = action.reason;
        next.agents[execution.agentId].status = 'blocked';
        add('execution_failed', { reason: action.reason }, execution.agentId, activity.id, execution.id);
        break;
      }
      case 'wait': {
        const activity = next.activities[action.activityId];
        if (!activity || !activity.ownerId) return this.rejected(action, revision, 'activity does not exist');
        activity.status = 'waiting';
        activity.blockedReason = action.reason;
        next.agents[activity.ownerId].status = 'waiting';
        add('activity_waiting', { reason: action.reason }, activity.ownerId, activity.id);
        break;
      }
      case 'release_resource': {
        const resource = next.resources[action.resourceId];
        if (!resource || !resource.reservedBy.includes(action.activityId)) return this.rejected(action, revision, 'resource is not reserved by activity');
        resource.reservedBy = resource.reservedBy.filter(id => id !== action.activityId);
        add('resource_released', {}, null, action.activityId, null, null, action.resourceId);
        break;
      }
      case 'reconcile': {
        for (const activity of Object.values(next.activities)) {
          if (activity.status !== 'waiting' || activity.inputArtifactIds.some(id => !next.artifacts[id])) continue;
          activity.status = 'ready';
          activity.blockedReason = null;
          if (activity.ownerId) next.agents[activity.ownerId].status = 'deciding';
          add('activity_ready', { inputCount: activity.inputArtifactIds.length }, activity.ownerId, activity.id);
        }
        break;
      }
      case 'send_message': {
        if (!next.agents[action.fromAgentId]) return this.rejected(action, revision, 'sender agent does not exist', action.fromAgentId);
        if (next.messages[action.id]) return this.rejected(action, revision, 'message already exists', action.fromAgentId);
        next.messages[action.id] = { id: action.id, fromAgentId: action.fromAgentId, toAgentId: action.toAgentId, body: action.body, consumed: false };
        add('message_sent', { bodyLength: action.body.length }, action.fromAgentId);
        break;
      }
    }

    next.revision = revision;
    next.events.push(...events);
    this.state = next;
    return { action, revision, events: clone(events), state: clone(next), stateSha256: stateSha256(next) };
  }

  private rejected(action: Action, revision: number, reason: string, actorId: string | null = null, activityId: string | null = null, executionId: string | null = null): Transition {
    const next = clone(this.state);
    const rejection = event(revision, 1, 'action_rejected', { reason }, actorId, activityId, executionId);
    next.revision = revision;
    next.events.push(rejection);
    this.state = next;
    return { action, revision, events: [rejection], state: clone(next), stateSha256: stateSha256(next) };
  }
}
