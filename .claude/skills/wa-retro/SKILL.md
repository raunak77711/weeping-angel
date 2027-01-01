---
name: wa-retro
description: Run a short, evidence-based retrospective after a hackathon and turn lessons into changes for next time. Use after submission, not during the event.
---

# RETRO: make the next one easier

**Input:** `intel/`, `git log`, judge feedback, the team. **Output:** `intel/RETRO.md`, one page.

Sleep first. Then take 30 minutes.

1. **Build the timeline from evidence:** commit times, DECISIONS, BLOCKERS. When did the skeleton deploy? When did P0 finish? When was the first rehearsal?
2. **Compare plan and reality** for each phase. Estimates against actuals for the five biggest tasks.
3. **Ask each person** for one thing to keep, one to change, one surprise. Collect before discussing. Do not fill in answers for anyone.
4. **Find causes, not culprits.** "The schema changed at hour 20 because the contract had no error shape", not "Ben was slow".
5. **Choose three changes at most,** each with an owner. Where possible make it a setting or a file: a new `focusFactor`, a template line, a starter repo.
6. **Judge the tooling too.** Which workflows helped, which were ignored, where did agents waste time? Delete what nobody used.

## RETRO.md

```
Result: <placing and feedback, word for word>
Timeline: <5 to 8 dated lines>
Keep / Change / Surprise: <by person>
Three changes: <what, where it lives, owner>
The project: continue, archive or hand over? <decision, owner>
```

If the project stops: turn off paid services, rotate keys used in the demo, delete test users' data.
