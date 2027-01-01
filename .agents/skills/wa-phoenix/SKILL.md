---
name: wa-phoenix
description: Recover a broken hackathon build, deployment, merge or demo with fast diagnosis, rollback and fallback plans. Use when something that worked is failing or the team is stuck.
argument-hint: "[what broke, or the error text]"
---

# PHOENIX: get back to working

**Goal:** a working demo path, soonest. Understanding everything can wait.

## First two minutes

1. `wa clock`. Time left decides how deep you may dig.
2. **Save the evidence:** the full error text, what was run, the last time it worked.
3. **Protect work:** commit or stash on a branch. Never use `reset --hard`, `clean`, or a force push to "fix" things without a human yes.

## Choose a route

| Situation | Route |
|---|---|
| Last good commit is known and losing the change is fine | **Revert** it. Diagnose later |
| Broke recently, cause unclear | `git bisect`, or compare with the last good commit |
| The error names a file and line | Fix that, smallest change |
| Works locally, fails deployed | Compare env vars, versions, build command, file-name case |
| An outside service is down | Go to plan B now |
| 30 minutes gone without a new fact | Stop. Use [references/fallbacks.md](references/fallbacks.md) |

## Diagnose

Use the `systematic-debugging` skill if installed. In short: reproduce, read the *first* error and not the last, form one hypothesis, change one thing, run again. Undo changes that did not help. Hand noisy log reading to `wa-fixer`.

Three failed fixes mean the theory is wrong, not that a fourth is needed. Step back and question the design, or take plan B.

## Before leaving

- The command that failed now passes, and the demo path works.
- Temporary logging is gone.
- One line in PROGRESS.md: cause, fix, proof. Tick the blocker.
- If you used plan B, update "Real, simulated, or faked" in REQUIREMENTS.md.
