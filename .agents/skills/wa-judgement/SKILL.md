---
name: wa-judgement
description: Simulate a panel of hackathon judges who score innovation, impact, technical execution, usability and feasibility with evidence. Use to stress-test an idea, build or pitch.
argument-hint: "[idea | build | pitch]"
---

# JUDGEMENT: hear it from us first

**Input:** what a judge would see: the demo URL or app, PITCH.md, PROBLEM.md. **Output:** scores with evidence, and the three changes worth making.

## Steps

1. **Use fresh eyes.** Run the panel as `wa-judge` subagents that receive only what judges will receive. You helped build this, so your own view is biased. Three judges for a full review, one for a quick check.
2. Give each a different persona from [references/judges.md](references/judges.md), plus the published criteria.
3. Each judge scores **before** seeing the others, and quotes what led to each score.
4. Combine: show the spread, not only the average. A disagreement of two points or more is the most useful finding.
5. Choose the **three** changes with the best score gain per hour left (`wa clock`). Ignore the rest.
6. Turn the hardest questions into rows in PITCH.md.

## Rules

- No flattery. If it would not place, say so and say why.
- "I could not tell" is a valid score reason, and means the pitch failed to show it.
- Judges cannot credit what is not shown. Do not explain on the team's behalf.
- Check claims against RESEARCH.md. Flag anything unsourced.
- These scores are simulated. Use them to find weaknesses, never as a prediction.

## Output

| Criterion | Judge A | B | C | Evidence or gap |
|---|---|---|---|---|

Then: the one-sentence verdict, three changes with hours each, five hardest questions.
