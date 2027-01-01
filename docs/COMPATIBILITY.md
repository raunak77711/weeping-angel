# Claude Code and Codex compatibility

Checked on 1 January 2027 with **Claude Code 2.1.335** and **Codex CLI 0.180.0-alpha.5.1** on Windows 11.

**Evidence:** *live* = seen in the real program. *docs* = official documentation only.

| Capability | Claude Code | Codex | Status | Evidence |
|---|---|---|---|---|
| Project instructions | `CLAUDE.md` importing `AGENTS.md` | `AGENTS.md` | Shared text | live, both |
| Skills | `.claude/skills/` | `.agents/skills/` | Same files, mirrored | live, both |
| Choosing a skill unprompted | Uses descriptions | Names only since 0.176 | **Adapted:** routing table in `AGENTS.md` | live, both |
| Starting a workflow | `/wa-forge` | `$wa-forge` or `/skills` | Supported | live in Claude Code; docs for Codex |
| Subagents | `.claude/agents/*.md` | `.codex/agents/*.toml` | **Adapted:** TOML is generated | live discovery, both |
| Tool limits per subagent | `tools:` is enforced | Not enforceable: agents inherit the session's sandbox | **Partial in Codex:** written as instructions | docs |
| MCP servers | `.mcp.json` | `.codex/config.toml` | One registry, two outputs | live, both |
| Session start context | Hook | Hook, after trust | Shared script | live, both |
| Secret guard on edits | `Write`, `Edit` | `apply_patch` | Shared script | live, both |
| Snapshot before compaction | `PreCompact` | `PreCompact` | Shared script | script tested; event from docs |
| Progress reminder | `Stop` | `Stop` | Shared script, never blocks | live in Codex; script tested |
| Hook approval | Workspace trust | Trust, plus `/hooks` for each change | Differs | docs |
| Command rules | `permissions.ask` and `deny` | `.codex/rules/*.rules` | **Adapted** | rules tested with `codex execpolicy`; Claude Code from docs |
| Hiding `.env` from the agent | `deny` rule for the Read tool | No equivalent in this setup | **Unsupported in Codex** | docs |
| Worktree per subagent | `isolation: "worktree"` | `wa worktree add` | **Adapted** | `wa worktree` tested |
| Shared `intel/` and `wa` | Yes | Yes | Supported | tested |
| Custom slash commands | Skills are commands | Custom prompts are deprecated | We ship skills only | docs |

## Worth knowing

- The secret guard watches edit tools. A shell command can still write a file, so the Git pre-commit scan is the second net, and your own care is the third.
- Claude Code's `deny` rule stops its Read tool from opening `.env`. It does not sandbox every program the shell runs.
- In Codex, a sandboxed agent in a worktree may be unable to update the shared task board. The main session does it instead.
- Codex hooks were exercised through a local mock model, so no live Codex model has run a full workflow yet.
- Linux: all tests and setup passed on Ubuntu under WSL with Node 18, without the agents themselves. macOS has not been tested. The CI workflow covers both once this is on GitHub.
