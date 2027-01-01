---
name: wa-chronos
description: Track a hackathon deadline, measure progress, surface blockers and recommend feature cuts or feature freeze. Use at phase changes, when behind schedule, or when asked what to do next.
argument-hint: "[status | replan | freeze]"
---

# CHRONOS: spend the remaining hours well

**Input:** `wa clock`, `wa status`, recent commits. **Output:** one clear recommendation, and the board updated after a human agrees.

Time comes from `wa clock`. Never estimate the current hour yourself.

## Steps

1. Run `wa clock` and `wa status`. If the clock is not running, ask for the start time and set it.
2. **Correct the board first.** Compare TASKS.md with `git log`. Anything `doing` for twice its estimate is a blocker. Any `done` without evidence is `unverified`.
3. **Ask one question:** if we stopped building now, could we demo? If not, only P0 work is allowed.
4. **Clear blockers.** Each gets an owner, a plan B, and a time at which plan B starts.
5. **Cut or freeze** with [references/cuts-and-freeze.md](references/cuts-and-freeze.md). `wa clock` computes the candidates; you judge which hurts the story least.
6. **Recommend,** then wait for a yes before cutting.

## Answer in this shape

```
Hour 27 of 48. Freeze in 15h. P0: 5 of 7 done, 1 unverified, 1 blocked.
Demo today: no, because sync is unfinished.
Over capacity by 6h. Recommend cutting T12 and T14. Cost: no map filters.
Next 3 hours: Asha T7, Ben T9, Chen verifies T5.
Decision needed: agree to the cuts?
```

After approval: `wa task set T12 cut --note "<why>"`, and add one entry to DECISIONS.md.
