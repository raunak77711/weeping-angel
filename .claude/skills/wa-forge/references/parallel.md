# Parallel development

## Isolation

| Platform | How |
|---|---|
| Claude Code | Start the subagent with `isolation: "worktree"`. The bundled settings base it on your current commit |
| Codex | `wa worktree add T3`, then tell the subagent to work only in `.worktrees/T3` |
| Humans | `wa worktree add T3`, or separate clones |

Commit contracts and stubs **before** branching. Uncommitted files do not exist in a worktree. Each worktree needs its own dependency install, its own port, and its own `.env`.

## Who writes what

- Builders change only files inside their lane.
- Shared files (package manifest, lockfile, routes, schema, global styles) belong to the integrator. A builder who needs a change asks for it in the report.
- `intel/` is written by the orchestrator. `wa task` is safe from any worktree: it locks and updates the main checkout.
- Two people on two computers: pull, claim, push right away. The claim commit is the lock.

## Brief template

A subagent sees only what you send it.

```
Task: T3, Report form saves offline
Work in: .worktrees/T3 (branch wa/T3)
Read first: intel/API-CONTRACTS.md (POST /api/reports), intel/REQUIREMENTS.md row 2
You own: src/features/report/**
Do not touch: package.json, src/app/layout.tsx, intel/
Done when: submitting offline shows "saved", and it syncs after reconnecting
Prove it with: npm test -- report
Return: files changed, command output, what is partial or unverified, requests for shared files
```

## When not to parallelise

The first two hours of code, anything touching the schema, debugging, and the last phase.
