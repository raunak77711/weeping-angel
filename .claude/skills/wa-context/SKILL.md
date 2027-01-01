---
name: wa-context
description: Keep hackathon project knowledge in small shared files so people and agents can hand over or resume without rereading everything. Use when switching person, session or tool, or when context is filling up.
---

# CONTEXT: remember on disk, not in the chat

Chat history disappears. `intel/` stays, and both Claude Code and Codex read it.

## Handing over

1. Commit your work, even if it is partial. Say so in the message.
2. Make TASKS.md true: `partial`, `unverified` or `blocked`, with a note.
3. Run `wa handoff`. It fills in time, tasks, commits and uncommitted files.
4. Write the four notes at the top of HANDOFF.md by hand: working on, learned, do next, do not touch. "Learned" matters most: dead ends save the next person hours.

## Resuming

`wa status`, then HANDOFF.md, then your task row, then only the files that row needs. After an automatic compaction, `intel/.state/snapshot.md` has the state from just before.

## What goes where

| Fact | File |
|---|---|
| A choice and its reason | DECISIONS.md |
| A milestone and its proof | PROGRESS.md |
| Something in the way | BLOCKERS.md |
| A sourced fact | RESEARCH.md |
| A shape two lanes share | API-CONTRACTS.md |

## Keep it lean

- Link to code (`src/api/report.ts:42`) instead of pasting it.
- No transcripts, logs, secrets or personal data.
- A file longer than about 150 lines is not being read. Summarise finished parts.
- Send noisy work (log reading, wide searches, long research) to a subagent and keep only its conclusion.
- Start a fresh session at each phase change. It is cheaper and sharper than a long one.
- If a file and the code disagree, the code is right: fix the file.
