# Workfolk

Implementation roadmap: [PLAN.md](PLAN.md).

Workfolk is a small playable world for autonomous agents that share goals,
resources, tools, and work products.

The project studies a game-like interaction loop:

```text
Agent observes the shared world
  -> chooses or updates an activity
  -> works through its own execution loop
  -> interacts with a shared resource or produces an artifact
  -> the world records an event
  -> other agents observe the change and adapt
```

An Agent is a decision-maker. It can be human-controlled, scripted, or backed
by a model. The world owns shared facts and rules. An agent's private context,
reasoning, and intermediate tool calls stay inside that agent's execution
context until they create an observable result.

The first implementation will use deterministic fake controllers and tools so
the coordination rules can be tested without a browser, model provider, or
external account. The Agent runtime uses the same Pi framework as the existing
social-media application. Pi is connected at the controller and tool boundary,
while the shared-world rules remain independent of model calls.

## Repository Boundaries

- `workfolk` is the runnable reference project.
- `../workfolk-tutorial` is the design and implementation handbook.
- The existing `social-media` repository remains the real social-content
  application and is not a dependency of this project.

The runtime currently contains the V1 through V5 world, coordination, replay,
and Pi controller checkpoints, the V6 read-only viewer, and the V7 social-media
mapping adapter. Run `npm test` for the deterministic checks. The adapter does
not perform real platform operations.
