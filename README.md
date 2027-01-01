<p align="center">
  <img src="docs/assets/banner.svg" alt="Weeping Angel. Think faster. Build smarter. Ship before time runs out." width="100%">
</p>

<p align="center">
  <b>A hackathon toolkit for Claude Code and OpenAI Codex.</b><br>
  It takes a team from a problem statement nobody has seen to a tested, deployed, rehearsed demo.
</p>

<p align="center">
  <a href="#start-in-five-minutes">Start</a> ·
  <a href="#the-workflows">Workflows</a> ·
  <a href="#what-a-weekend-looks-like">Example</a> ·
  <a href="docs/HACKATHON-DAY.md">Hackathon-day guide</a> ·
  <a href="#does-it-work">Test results</a> ·
  <a href="#limits">Limits</a>
</p>

---

Coding agents are fast. Hackathons are still lost in the usual ways: building the wrong thing, four parts that never meet, "it's done" when nobody ran it, and a demo first rehearsed on stage.

**Don't blink.** Weeping Angel watches for those four while you build.

| The usual failure | What stops it |
|---|---|
| Building the example from the brief instead of solving the problem | `oracle` quotes each requirement. `genesis` compares several ideas. **People choose** |
| Agents overwriting each other | One worktree per task, and a locked task board both tools share |
| "Done!" (it was not) | A task closes only with a passing command or a note of what you saw |
| No idea how late you are | A real clock that compares the work left with the hours left, and suggests cuts |
| An API key on GitHub | Scanned as the agent edits, and again at commit |
| The demo breaks | Fallback plans, a feature freeze, and a mock jury before the real one |

## Start in five minutes

You need [Node.js](https://nodejs.org) 18+, [Git](https://git-scm.com), and Claude Code or Codex. There is nothing to `npm install`.

```bash
git clone <this repository> weeping-angel
cd weeping-angel

sh setup.sh  --target ../my-app --git-init --start        # macOS, Linux
.\setup.ps1 --target ..\my-app --git-init --start        # Windows
```

Open `my-app` in your agent, paste the problem statement, and go:

| Claude Code | Codex |
|---|---|
| `/wa-oracle <problem statement>` | `$wa-oracle <problem statement>` |

Setup keeps your existing configuration, backs up anything it edits, and can be run again or [removed](docs/INSTALL.md). Add `--dry-run` to look first.

## The workflows

<p align="center"><img src="docs/assets/timeline.svg" alt="Default 48-hour schedule: understand, plan, build, integrate, refine, freeze and ship" width="100%"></p>

| | Say | You get |
|---|---|---|
| **ORACLE** | `/wa-oracle` | The problem decoded: one real user, sourced research, hidden constraints |
| **GENESIS** | `/wa-genesis` | 8 to 12 different ideas, the best ones scored, three to choose from |
| **BLUEPRINT** | `/wa-blueprint` | MVP scope, architecture, data model, API contracts, ordered tasks |
| **FORGE** | `/wa-forge` | Parallel building in lanes, merged one branch at a time |
| **SENTINEL** | `/wa-sentinel` | Tests, review, security screening, a walk through the demo |
| **CHRONOS** | `/wa-chronos` | Where you stand, what is blocked, what to cut |
| **PHOENIX** | `/wa-phoenix` | Broken things working again, or a plan B |
| **JUDGEMENT** | `/wa-judgement` | A sceptical jury with fresh eyes |
| **SHOWTIME** | `/wa-showtime` | Pitch, demo script, answers to hard questions |

Plus `/wa-submit` for the final checks, `/wa-context` for handovers and `/wa-retro` for afterwards. In Codex, type `$` instead of `/`. You can also just describe what you want; the rules file points the agent to the right workflow.

```mermaid
flowchart LR
  P([Problem statement]) --> O[ORACLE] --> G[GENESIS]
  G --> H1{{Team picks the idea}} --> B[BLUEPRINT]
  B --> H2{{Team agrees the scope}} --> F[FORGE]
  F <--> S[SENTINEL]
  S --> J[JUDGEMENT] --> T[SHOWTIME] --> H3{{A person submits}}
  C[CHRONOS] -. time and cuts .-> F
  F -. something broke .-> X[PHOENIX] -.-> F
```

The hexagons are yours. Agents recommend; people choose the idea, cut features, deploy and submit.

## What a weekend looks like

```console
$ node .weeping-angel/wa.mjs clock
Clock: 27h00m in, 21h00m left of 48h
Phase: Parallel implementation (wa-forge), ends in 1h00m
Feature freeze in 15h00m

Open work 46.0h, realistic capacity before freeze 36.0h
Over budget. Suggested cuts, in order (a human decides):
  T12 P2 6h Map filters
  T14 P2 4h Dark mode

$ node .weeping-angel/wa.mjs task done T7
"done" needs proof: --run "npm test" (preferred) or --evidence "what you saw".
No proof yet? Use: wa task set T7 unverified
```

Everything important lives in `intel/` as plain Markdown, so a teammate, a new session or the other tool can take over:

```
intel/
  PROBLEM  RESEARCH  REQUIREMENTS  ARCHITECTURE  API-CONTRACTS
  DECISIONS  TASKS  PROGRESS  BLOCKERS  HANDOFF  DEMO  PITCH
```

**A different length?** `--hours 24` scales the schedule. Change the phases and team size in `.weeping-angel/config.json`.

**AI not allowed?** `--manual` installs the templates and the command line only. See the [manual guide](.weeping-angel/MANUAL.md).

## What is inside

**12 specialists:** `researcher` `strategist` `architect` `frontend` `backend` `ai` `tester` `security` `fixer` `shipper` `pitcher` `judge`. Each has set inputs, permissions, a finish line and a handover. Your main session is the orchestrator.

**12 workflow skills**, written for this project, with details loaded only when needed.

**8 skills by others**, reviewed and pinned, plus 2 optional: design, React, debugging, Postgres and browser testing. [Credits and licences](THIRD_PARTY.md).

**2 MCP servers** on by default (Context7 for current docs, Playwright for a browser) and [3 optional](docs/MCP.md), all read-only: GitHub, Supabase, any SQL database.

**4 quiet hooks:** state at session start, secret guard, snapshot before compaction, progress reminder. No model calls, no loops.

**Claude Code and Codex share it all.** [What is shared, adapted and unsupported](docs/COMPATIBILITY.md).

## Does it work?

Measured on one laptop, on Windows 11 and on Ubuntu under WSL. Raw numbers are in [bench/results](bench/results), and the method is in [docs/BENCHMARKS.md](docs/BENCHMARKS.md).

| Check | Result |
|---|---|
| Automated tests | 38 of 38 pass on Windows 11 and on Ubuntu |
| Install into a new project, with diagnosis | 3.3 s on Windows, about 1 s on Ubuntu |
| Seen by the real programs | Skills, agents and MCP servers load in Claude Code and Codex. The hooks fire in both |
| Recovery drills: failing test, leaked key, deleted agent, clashing notes | 7 of 7 handled |
| Context used in every Claude Code session | About 2,200 tokens (estimate) |

**Is it better than the agent alone?** On two unseen problems, one run each:

| | With Weeping Angel | Agent alone |
|---|---|---|
| Plan checklist, two problems | 17/17 and 17/17 | 14/17 and 13/17 |
| Hidden constraints noticed | 5/5 and 5/5 | 5/5 and 5/5 |
| Planning time | 485 s and 275 s | 205 s and 248 s |
| Planning cost | $0.62 and $0.53 | $0.39 and $0.46 |
| Prototype built (one problem) | Runs, 12 tests pass, 267 s | Runs, 8 tests pass, 166 s |

So the plans were more complete, with a specific user, acceptance tests and fallbacks. They also took longer and cost more. Both noticed every hidden constraint, and both built something that runs. We wrote the checklist, and the sample is tiny, so treat this as a hint and not as proof.

## Limits

- **No real team has used it at an event yet.** Rehearse with a [practice problem](bench/problems) first.
- **macOS is untested.** Linux was tested on Ubuntu under WSL only.
- **No live Codex model has run a whole workflow.** Loading, hooks and command rules were tested in the real Codex program with a stand-in model.
- **Codex cannot limit tools per agent.** There, a reviewer's "do not edit" is an instruction, not a lock.
- **The secret guard is a net, not a wall.** It knows common key formats and can miss others.
- **It costs time up front.** For a two-hour event, skip to `/wa-blueprint` or just build.

## Project layout

```
.agents/skills/       all skills (source)
.claude/agents/       the 12 specialists (source)
.claude/skills/       generated copy for Claude Code
.codex/               generated agents, MCP configuration, command rules
.weeping-angel/       the wa command, rules, templates, settings
scripts/              setup and sync
tests/  bench/        automated tests, benchmark problems and results
docs/                 guides
setup.* doctor.*      entry points for Windows, macOS and Linux
```

## Documentation

[Hackathon-day guide](docs/HACKATHON-DAY.md) · [Installation](docs/INSTALL.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [How it works](docs/ARCHITECTURE.md) · [Compatibility](docs/COMPATIBILITY.md) · [MCP servers](docs/MCP.md) · [Benchmarks](docs/BENCHMARKS.md) · [Starting audit](docs/AUDIT.md)

**Changing the toolkit:** edit the sources, run `npm run sync`, then `npm test`.

---

<sub>An independent project, not affiliated with the BBC or <i>Doctor Who</i>. Third-party skills keep their own licences. This repository's own files have no licence yet, so default copyright applies until the owner adds one.</sub>
