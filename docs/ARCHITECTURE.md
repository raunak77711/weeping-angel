# How it works

## One source for each thing

| Edit this | Generated from it |
|---|---|
| `.agents/skills/` | `.claude/skills/` |
| `.claude/agents/*.md` | `.codex/agents/*.toml` |
| `.weeping-angel/INSTRUCTIONS.md` | the block in `AGENTS.md` |
| `.weeping-angel/mcp.json` | `.mcp.json`, `.codex/config.toml` |

`npm run sync` regenerates; `npm run sync:check` and the tests fail on drift. Mirrors are real files, because links break on Windows and in clones.

## Three layers

1. **Always loaded:** one short rules file with a routing table, plus skill and agent names. It is paid for in every session, so a test caps its size.
2. **Loaded on use:** a `SKILL.md` of under 90 lines.
3. **Loaded on demand:** files in `references/`.

Anything that can be computed is code rather than a prompt: time left, capacity, dependency order, secret patterns, proof of completion.

## Requested skills, and where they live

Nineteen separate skills would cost context in every session, so related ones share a workflow and load as references.

| Capability | Location |
|---|---|
| Problem statement decoding | `wa-oracle/references/decoding.md` |
| Problem research | `wa-oracle/references/research.md` |
| Idea generation | `wa-genesis/references/ideation.md` |
| Innovation scoring | `wa-genesis/references/scoring.md` |
| Feasibility analysis | `wa-genesis/references/feasibility.md` |
| MVP scoping, feature prioritisation | `wa-blueprint/references/mvp-scope.md` |
| Deadline-aware planning, team allocation | `wa-blueprint/references/planning.md` |
| Parallel development | `wa-forge/references/parallel.md` |
| Integration planning | `wa-forge/references/integration.md` |
| Emergency debugging | `wa-phoenix`, with `systematic-debugging` |
| Feature freeze | `wa-chronos/references/cuts-and-freeze.md` |
| Demo readiness | `wa-showtime/references/demo.md` |
| Pitch storytelling | `wa-showtime/references/story.md` |
| Judge simulation | `wa-judgement` |
| Context management | `wa-context` |
| Submission readiness | `wa-submit` |
| Retrospective | `wa-retro` |

## Requested roles, and who fills them

| Role | Agent |
|---|---|
| Orchestrator, project management | The main session, guided by `wa-forge` and `wa-chronos` |
| Problem analysis, research | `wa-researcher` |
| Innovation, validation, product strategy | `wa-strategist` |
| System architecture | `wa-architect` |
| UI/UX design, frontend | `wa-frontend` |
| Backend, database | `wa-backend` |
| AI and LLM integration | `wa-ai` |
| Testing | `wa-tester` |
| Security | `wa-security` |
| Debugging, recovery | `wa-fixer` |
| Deployment, documentation | `wa-shipper` |
| Pitch | `wa-pitcher` |
| Mock judging | `wa-judge` |

The orchestrator is not a subagent because it must talk to you and start the others.

## Parallel work without lost updates

- `wa task` takes a lock and writes atomically. Twelve simultaneous writers lose nothing (tested).
- From any worktree, `wa` updates the board in the main checkout.
- `PROGRESS`, `DECISIONS` and `BLOCKERS` are append-only and use Git's union merge.
- Across computers, Git is the referee: pull, claim, push.

## Hooks

Four, all in `.weeping-angel/lib/hooks.mjs`. None calls a model or the network. None can make a turn continue, so none can loop. A crash in a hook is logged and ignored. Lint, types and tests run when you call `wa check`, not after each edit.
