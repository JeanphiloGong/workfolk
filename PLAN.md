# Workfolk Implementation Plan

Workfolk is the runnable implementation of the Agent Kernel Platform. The detailed architecture, contracts, and tutorial steps live in the sibling [`workfolk-tutorial`](https://github.com/JeanphiloGong/workfolk-tutorial) repository. This file keeps the implementation repository's delivery order visible.

## Current baseline

- TypeScript runtime with `World`, `Action`, `Transition`, `WorldEvent`, `Journal`, and replay.
- Deterministic scripted controllers and tools for coordination tests.
- Pi controller at `src/workfolk/pi-controller.ts`.
- Viewer and social adapter prototypes.
- `npm test` is the deterministic regression check.

## Implementation milestones

### K0 · Kernel contracts

Freeze generic execution contracts around Task, Run, Session, Agent, Runtime, ToolCall, ToolResult, Event, Checkpoint, Approval, Capability, and Artifact.

Workfolk's current `World` remains the first reference environment. Shared-world rules stay outside provider-specific code.

### K1 · Workflow runtime

Add workflow steps, dependencies, cancellation, retry, checkpoint recovery, and replayable execution boundaries.

Acceptance requires a linear workflow, a parallel activity flow, and a recoverable failure using the same runtime.

### K2 · App SDK and lifecycle

Add App manifest, namespace, commands, projections, storage boundary, UI entrypoint, installation, version validation, and rollback.

Acceptance requires two independent Apps to run without Kernel-specific branches.

### K3 · Multica-style App

Build Issue, Project, Agent Assignment, Runtime, Run, Review Gate, and Issue Projection on the Kernel.

Acceptance is Issue → Agent → Runtime → Run → Tool Events → Review.

### K4 · Orca-style App

Build Goal, Coordinator, Worker Task, Worktree, Worker Session, Diff Review, and Cleanup on the Kernel.

Acceptance is Goal → Coordinator → Worker → Worktree → Review/Cleanup.

### K5 · Agent App Builder

Allow a restricted Agent to inspect an App SDK, propose an App change, run validation, create a version, and install or roll it back after approval.

### K6 · App Registry

Add a local Registry first, then package compatibility, signatures, install history, upgrade, rollback, and optional remote distribution.

## Boundaries

- Pi is the first runtime adapter. Provider-specific code belongs behind the controller or adapter boundary.
- Tools are declared capabilities. Agents cannot mutate `WorldState` directly.
- Events and checkpoints remain the source for replay and recovery.
- Multica-style and Orca-style behavior belongs in Apps, not in Kernel conditionals.

## Verification

Every milestone must keep `npm test` passing and add a focused acceptance scenario. The final freeze must run both default Apps and a third minimal App without changing Kernel source.

See the canonical architecture and tutorial plan in [`workfolk-tutorial/plans/agent-kernel-platform.md`](https://github.com/JeanphiloGong/workfolk-tutorial/blob/main/plans/agent-kernel-platform.md) and issue [#1](https://github.com/JeanphiloGong/workfolk/issues/1).
