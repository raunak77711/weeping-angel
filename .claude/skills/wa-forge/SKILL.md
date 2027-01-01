---
name: wa-forge
description: Coordinate hackathon implementation with parallel agents or teammates, task dependencies, worktrees and integration. Use when building planned features. For one small fix, just make the fix.
argument-hint: "[task id, lane, or 'next']"
---

# FORGE: build in parallel without colliding

**Input:** `intel/TASKS.md` with a passing `wa task lint`, and contracts for anything shared. **Output:** merged, running code, with proof in TASKS.md.

You are the orchestrator: pick, brief, merge, verify. In a short sequential stretch, just build it yourself.

## The loop

1. `wa status`, then `wa task next`. Finish `doing` and `partial` work before starting new work.
2. **Decide how many.** Default to one. Go parallel only if the tasks are in different lanes, neither needs the other's output, and contracts exist. Three builders at most: merging is the bottleneck. See [references/parallel.md](references/parallel.md).
3. **Claim:** `wa task claim T3 --owner <name>`.
4. **Brief** each builder (`wa-frontend`, `wa-backend`, `wa-ai`) with the template in that reference.
5. **Integrate one branch at a time** with [references/integration.md](references/integration.md). Run the app after each merge.
6. **Verify yourself.** A subagent saying "done" is not proof. Look at the diff, then `wa task done T3 --run "<command>"`.
7. Commit, add a line to PROGRESS.md, check `wa clock`, repeat.

## Stop and change mode when

- The main branch has been broken for 20 minutes: `wa-phoenix`.
- You are over capacity, or a phase has ended: `wa-chronos`.
- Everything in P0 is done: `wa-sentinel`, before starting any P1.
- A task needs something outside REQUIREMENTS.md: ask a human.

## Done when

Every P0 task is `done` with evidence, main builds, and the demo path works on the deployed URL.
