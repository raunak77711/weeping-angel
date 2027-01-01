---
name: wa-genesis
description: Generate several distinct hackathon ideas and score them on impact, originality, feasibility and time. Use after the problem is understood and before planning. Helps a team choose; never chooses for them.
argument-hint: "[optional direction or constraint]"
---

# GENESIS: many ideas, one honest choice

**Input:** `intel/PROBLEM.md`, `intel/RESEARCH.md`. **Output:** the scored shortlist in `intel/IDEAS.md`, then the team's choice in `intel/DECISIONS.md`. **Time box:** about 3% of the event.

If those files are empty, run `wa-oracle` first.

## Steps

1. **Ask the team for their ideas first,** before showing yours. Yours will anchor them.
2. **Generate 8 to 12 ideas** with [references/ideation.md](references/ideation.md). Each differs in *mechanism*, not in wording. For real diversity, give two or three `wa-strategist` subagents different starting lenses and do not show them each other's ideas.
3. **Kill weak ones fast:** breaks a hard requirement, needs data you cannot get, or the demo is only a form and a table.
4. **Score the best 4 or 5** with [references/scoring.md](references/scoring.md). Give a reason for each number.
5. **Check feasibility** of the top 3 with [references/feasibility.md](references/feasibility.md). Spike the riskiest part for 20 minutes if it decides the winner.
6. **Present** the top 3: one line, the demo moment, scores, biggest risk, what you would cut. Give your recommendation and the best argument against it.
7. **Wait for the team to choose.** Record it with the rejected options and a human name.

## Done when

`DECISIONS.md` holds the chosen idea, the reason, the runner-up (your fallback) and who decided. Next: `wa-blueprint`.
