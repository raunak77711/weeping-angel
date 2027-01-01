# Benchmarks

Everything here was measured, on one computer. Small samples: read them as evidence that something works, not as proof that it is better.

## 1. The framework itself

`npm run bench` runs without a model. It installs into a temporary project, times things, then breaks things on purpose. Raw output: [framework.json](../bench/results/framework.json).

Windows 11, Intel i5-1135G7, Node 26.13:

| Measure | Result |
|---|---|
| First install, with diagnosis | 3.3 s |
| Second install, with diagnosis | 2.7 s |
| Hook time, including starting Node | session start 219 ms, before an edit 176 ms, stop 189 ms |
| Always-loaded context in Claude Code | about 2,225 tokens: rules 594, skill list 1,124, agent list 507 |
| Skill names in Codex | about 73 tokens, plus the same rules |
| One workflow when used | about 377 to 496 tokens, before its reference files |

Tokens are estimated from text length, not counted by a tokenizer. With the laptop at full load from other work, the same first install took 17.7 s.

| Drill | Handled |
|---|---|
| A failing test is reported as failing | Yes |
| A task cannot close while its test fails | Yes |
| The same task closes once the test is fixed | Yes |
| A commit containing a key is refused | Yes |
| `doctor` notices a deleted agent | Yes |
| Running setup again restores it | Yes |
| Progress notes from two branches merge cleanly | Yes |

On Ubuntu under WSL with Node 18.20.8: all 38 tests passed in 5.7 s, and setup with diagnosis took 1.0 s.

## 2. With and without Weeping Angel

`bench/agents.mjs` gives the same unseen problem to Claude Code twice: once in a project with Weeping Angel, once in an empty one. Same model, tools, budget limit and closing instruction. Nobody answers questions during a run.

Afterwards, a separate model session checks each plan against a list of 17 yes/no items: 12 general ones and 5 constraints planted in that problem. Framework names are removed from the text first.

Model: Claude Sonnet, 1 January 2027. WA means with Weeping Angel.

**Plans**

| | Disaster, WA | Disaster, alone | Accessibility, WA | Accessibility, alone |
|---|---|---|---|---|
| General items | 12/12 | 9/12 | 12/12 | 8/12 |
| Planted constraints | 5/5 | 5/5 | 5/5 | 5/5 |
| Time | 485 s | 205 s | 275 s | 248 s |
| Cost | $0.62 | $0.39 | $0.53 | $0.46 |
| Turns | 26 | 13 | 25 | 14 |
| Words written | 5,912 | 6,420 | 6,899 | 8,896 |

Missed by the agent alone in both problems: one specific primary user, and an acceptance test for every must-have feature. Missed once each: a fallback for the riskiest part, marking unsourced facts as assumptions, and an early end-to-end skeleton.

**Prototype, disaster problem only**

| | WA | Alone |
|---|---|---|
| `npm test` | 12 pass | 8 pass |
| Home page responds | Yes | Yes |
| Time and cost | 267 s, $0.41 | 166 s, $0.34 |

With Weeping Angel, the agent left unfinished tasks marked `partial` or `unverified`, and none were wrongly marked `done`. More tests do not mean a better product: nobody compared the two with users.

**What this suggests:** more complete plans, for more time and money. Noticing the hidden constraints was a tie.

### Read this before quoting the numbers

- **We wrote the checklist and the framework.** Several items, such as "task list with dependencies", are things the workflows ask for. That favours Weeping Angel. The five planted constraints are the fairer part.
- One run per cell. Another run would give different numbers.
- The judge is a model. Removing names hides the source only partly, since the layout differs.
- Wall-clock times were affected by other work on the laptop.
- Each item is decided by a majority of three judge passes. An earlier version used one pass and marked an item wrongly.
- It measures plans, not winning.

## 3. What was not measured

| Asked for | Status |
|---|---|
| A complete 48-hour event with a real team | Not done. The only test that really counts |
| Time to first working prototype | One problem only, see the prototype table. Planning plus build: 752 s with, 371 s without |
| Codex against Claude Code | Codex was tested with a mock model, not in a real run |
| All six problems | Two were used. The others are ready for you |
| macOS | No such machine was available |

## Run it yourself

```bash
npm run bench

# These call a model and cost money. --budget is a limit in US dollars per run.
node bench/agents.mjs run --problem education --arm wa    --phase plan --budget 1.5
node bench/agents.mjs run --problem education --arm plain --phase plan --budget 1.5
node bench/agents.mjs judge --problem education
node bench/agents.mjs report
```

Problems: `education`, `agriculture`, `sustainability`, `public-services`, `accessibility`, `disaster`. All are fictional. They also make good practice exercises for a team.
