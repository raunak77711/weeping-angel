# Installation

## You need

| | Version | Why |
|---|---|---|
| Node.js | 18 or newer | Runs setup, hooks and the `wa` command |
| Git | 2.31 or newer | Worktrees, hooks, project discovery |
| Claude Code **or** Codex | Claude Code 2.1.277+, Codex 0.176+ suggested | The agent. Not needed in manual mode |
| Python 3 | optional | Only for the `ui-ux-pro-max` search script |

There is nothing to `npm install`. The toolkit has no package dependencies.

## 1. Get the framework

```bash
git clone <this repository> weeping-angel
cd weeping-angel
sh setup.sh            # Windows: .\setup.ps1
```

This checks your machine and the framework's own files. If Windows blocks scripts, run `powershell -ExecutionPolicy Bypass -File .\setup.ps1`.

Keep both folders outside OneDrive, Dropbox and iCloud. Syncing slows installs and can lock files during a build.

## 2. Install into your project

```bash
sh setup.sh --target ../my-app --git-init --dry-run    # look first
sh setup.sh --target ../my-app --git-init              # then do it
```

| Option | Effect |
|---|---|
| `--dry-run` | Shows what would change, writes nothing |
| `--git-init` | Creates a repository if the folder is not its own |
| `--start --hours 36` | Starts the clock as well |
| `--manual` | No-AI mode: templates and `wa` only |
| `--with find-skills` | Adds an optional skill |
| `--force` | Replaces files you edited, after backing them up |
| `--uninstall` | Removes what setup added. Keeps `intel/` and anything you edited |

Then **commit the result**, so teammates get everything by pulling. They do not need the framework clone.

## What it does to your files

| Your file | What happens |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `.gitignore`, `.gitattributes` | One marked block is added. The rest is untouched |
| `.claude/settings.json` | Hooks plus `ask` and `deny` rules are merged in. Never an `allow` rule |
| `.mcp.json`, `.codex/config.toml` | Missing servers are added. Yours win on a name clash |
| `.codex/hooks.json` | Hooks are merged in |
| A Git `pre-commit` hook | Installed only if you have none. Otherwise you get the line to add |
| Invalid JSON, or a file you changed | Left alone and reported |

Edited files are first copied to `.weeping-angel/backups/`. Running setup again is safe and updates only files you have not touched.

## 3. First start

**Claude Code.** Open the project and accept the workspace trust prompt. Approve the two MCP servers if you want them. Type `/wa-` to see the workflows.

**Codex.** Trust the project when asked; without trust, Codex ignores `.codex/`. Run `/hooks` once and approve the four hooks. Type `$wa-` to see the workflows.

**Check:** `node .weeping-angel/wa.mjs doctor`

## Updating and removing

```bash
git -C weeping-angel pull && ./weeping-angel/setup.sh --target my-app
./weeping-angel/setup.sh --target my-app --uninstall
```
