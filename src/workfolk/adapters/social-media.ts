import type { ActivityDraft, ArtifactDraft, Goal } from '../model.ts';

export interface SocialBrief {
  id: string;
  topic: string;
  audience: string;
  sourceText: string;
  acceptance: string;
}

export function goalFromBrief(brief: SocialBrief): Goal {
  return {
    id: `social-goal-${brief.id}`,
    title: `Prepare content about ${brief.topic} for ${brief.audience}`,
    acceptance: brief.acceptance,
    status: 'open',
    budget: { maxExecutions: 20, usedExecutions: 0 },
  };
}

export function researchActivity(brief: SocialBrief, agentId: string): ActivityDraft {
  return {
    id: `social-research-${brief.id}`,
    goalId: `social-goal-${brief.id}`,
    kind: 'social-research',
    proposedBy: agentId,
    ownerId: agentId,
    requiredCapabilities: ['research'],
  };
}

export function writingActivity(brief: SocialBrief, agentId: string, researchArtifactId: string): ActivityDraft {
  return {
    id: `social-writing-${brief.id}`,
    goalId: `social-goal-${brief.id}`,
    kind: 'social-writing',
    proposedBy: agentId,
    ownerId: agentId,
    requiredCapabilities: ['writing'],
    inputArtifactIds: [researchArtifactId],
  };
}

export function socialArtifact(id: string, kind: 'research' | 'draft' | 'review' | 'publish', body: string): ArtifactDraft {
  return { id, kind: `social-${kind}`, body };
}
