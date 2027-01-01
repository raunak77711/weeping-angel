---
name: wa-blueprint
description: Turn the chosen hackathon idea into MVP scope, architecture, database design, API contracts and a dependency-ordered task plan. Use before implementation, or when the scope changes.
argument-hint: "[chosen idea]"
---

# BLUEPRINT: the smallest plan that wins

**Input:** the decision in `intel/DECISIONS.md`, plus PROBLEM and RESEARCH. **Output:** REQUIREMENTS, ARCHITECTURE, API-CONTRACTS and TASKS in `intel/`. **Time box:** about 6% of the event.

No recorded decision? Go back to `wa-genesis` or ask the team. Do not pick for them.

## Steps

1. **Scope** with [references/mvp-scope.md](references/mvp-scope.md). Start from the demo moment and work backwards. Fill in "Explicitly not building".
2. **Get a human yes on scope** before designing. This is the cheapest moment to be wrong.
3. **Design.** Ask `wa-architect` for the stack, data model, lanes and contracts. Use [references/stack.md](references/stack.md). Prefer what the team already knows.
4. **Plan tasks** with [references/planning.md](references/planning.md), adding each through `wa task add`. T1 is always a walking skeleton, deployed.
5. **Check the plan:** `wa task lint`, then `wa clock`. If it is over capacity, cut now and not at hour 30.
6. **Trace it:** every hard requirement in PROBLEM.md maps to a P0 row, and every P0 row maps to tasks.

## Done when

- `wa task lint` passes and `wa clock` shows P0 fits with room to spare.
- Two people could start separate lanes now without asking each other anything.
- Every P0 row has an observable "done when".

Next: `wa-forge`.
