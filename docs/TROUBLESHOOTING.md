# Troubleshooting

Start with `node .weeping-angel/wa.mjs doctor`. It names the problem and the fix.

| What you see | Cause | Fix |
|---|---|---|
| Doctor: "Git root is C:\Users\you, not this folder" | A stray `.git` in a parent folder. Agents then treat the whole parent as the project | `git init` in the project folder, or setup with `--git-init` |
| Skills missing in Claude Code | Claude Code reads `.claude/skills`, not `.agents/skills` | Run setup again. Framework repo: `npm run sync` |
| Skills missing in Codex | Session started before install, or outside the repo | Restart Codex inside the project |
| Codex does not choose a workflow by itself | Since 0.176 Codex shows the model skill names without descriptions. Routing comes from `AGENTS.md` | Check that `AGENTS.md` has the Weeping Angel block, or call `$wa-forge` directly |
| Codex ignores agents, hooks or MCP | Project not trusted | Trust it, restart, then approve with `/hooks` |
| Codex hooks stopped after an update | Codex asks again when a hook definition changes | `/hooks` |
| `setup.ps1 cannot be loaded` | Windows execution policy | `powershell -ExecutionPolicy Bypass -File .\setup.ps1 --target ...` |
| Skill links broken after cloning on another computer | `npx skills add` can write absolute links | Replace them with real files: `npm run sync` in the framework repo |
| "Could not lock tasks" | A `wa` command was killed midway | Wait 15 seconds, or delete the folder named in the message |
| "Cannot write ... TASKS.md" inside a worktree | The agent's sandbox cannot reach the main checkout | Let the main session run the `wa task` command |
| Commit blocked, but it is not a key | False positive | Put `wa:allow-secret` in a comment on that line |
| Playwright MCP says the browser is missing | First use on this machine | `npx playwright install chromium`, ideally before the event |
| An MCP server says a variable is missing | Variables come from your shell, not from `.env` | Export it, then restart the agent |
| Everything is slow on Windows | Cloud-synced folder, or a full CPU | Move to `C:\dev`. Close other test runs |
| `wa` shows the wrong hour | Started late | `wa clock start --force --at 2027-03-14T09:00` |

## Switching parts off

- One session without hooks: set `WA_HOOKS=off` before starting.
- One hook for the team: set it to `false` under `hooks` in `.weeping-angel/config.json`.
- No progress reminder: `"progressNudgeMinutes": 0`.
- More checks before each commit: `"preCommit": ["secrets", "lint"]`. This slows every commit.
- Different commands: `"checks": { "test": "make test" }`.

## Something is really broken

Your work is safe: setup keeps backups in `.weeping-angel/backups/`. Uninstall, commit, reinstall. Nothing in `intel/` is removed.
