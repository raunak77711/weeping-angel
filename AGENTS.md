# Weeping Angel framework repository

This repo is the toolkit itself, not a hackathon project. Changing it? Then:

- Edit sources only, then run `npm run sync`: `.agents/skills/` (skills), `.claude/agents/` (agents), `.weeping-angel/INSTRUCTIONS.md` (shared rules), `.weeping-angel/mcp.json` (MCP). `.claude/skills/`, `.codex/agents/`, `.codex/config.toml`, `.mcp.json` and the block below are generated.
- Run `npm test` before saying anything works. Keep the runtime free of dependencies.
- Every always-loaded line costs tokens in every session. Put detail in a skill's `references/`.

The block below is what gets installed into projects.

<!-- weeping-angel:start -->
# Weeping Angel: hackathon working rules

This project is built under a deadline. `wa` below means `node .weeping-angel/wa.mjs`.

## Before you work

1. Run `wa status` for time left, tasks and blockers.
2. Read only the `intel/` files your task needs. `PROBLEM.md` and `REQUIREMENTS.md` decide scope.

## Which workflow to use

Claude Code: `/wa-forge`. Codex: `$wa-forge`. Pick by intent even when nobody names one:

| The request is about | Skill |
|---|---|
| Understanding the problem statement, users, existing solutions | wa-oracle |
| Generating and choosing ideas | wa-genesis |
| MVP scope, architecture, data, contracts, task plan | wa-blueprint |
| Building features, parallel work, integration | wa-forge |
| Reviewing, testing, security, "is it really working?" | wa-sentinel |
| Time, progress, blockers, what to cut, feature freeze | wa-chronos |
| Something is broken: build, deploy, demo, merge | wa-phoenix |
| Honest critique from a judge's seat | wa-judgement |
| Pitch, slides, demo script, Q&A | wa-showtime |
| Final submission checks | wa-submit |
| Handing over, context getting full, resuming | wa-context |
| Lessons after the event | wa-retro |

Specialist subagents are named `wa-*`. Delegate work that is independent or noisy. If your platform cannot start one, read `.claude/agents/<name>.md` and play that role yourself. Small jobs need no workflow and no subagent: just do them.

## Rules that do not bend

- **Proof before "done".** Close a task with `wa task done T3 --run "<command>"`. Written but not run is `unverified`; half working is `partial`. Report skipped checks as skipped.
- **Humans decide the product.** Idea choice, scope cuts, public claims, spending money, deploying publicly and submitting need a human yes.
- **Scope is REQUIREMENTS.md.** New ideas go to a P2 task, not into the code.
- **One writer per file.** Change `TASKS.md` only through `wa task`. Stay inside your lane's folders. Parallel writers each use a worktree.
- **Keys live in `.env`.** Never in code, `intel/`, logs or chat. Add names to `.env.example`.
- **Nothing invented.** No made-up statistics, users, quotes, results or integrations. Label simulated parts as simulated.
- **Stuck for 20 minutes?** Log it in `BLOCKERS.md`, then use the plan B.
- **After a milestone:** commit, add one line to `PROGRESS.md`, and run `wa handoff` before stopping.
<!-- weeping-angel:end -->
