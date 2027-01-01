# Starting point and choices (1 January 2027)

## What was here

| Found | State | Action |
|---|---|---|
| Git | Not a repository. Git used a stray one in the home folder | Ran `git init` here. The stray one is untouched |
| 6 skills in `.agents/skills`, pinned in `skills-lock.json` | Healthy | Kept |
| 6 links in `.claude/skills` | Absolute paths to one computer | Replaced with real files |
| `ui-ux-pro-max-skill/` | Full upstream clone with its own `.git`, no local changes, same commit as the installed skill | Ignored by Git, not deleted |
| Everything Claude Code (ECC) | **Not installed** | Two skills taken; see below |
| Agents, hooks, MCP, instructions, docs, tests | None | Built |

## Security review of third-party skills

Read or searched for network calls, process spawning, `eval` and encoded content.

- Skill scripts that run: the `ui-ux-pro-max` Python search (reads local data) and `find-polluter.sh` from Superpowers (runs your tests). No hidden downloads were found.
- `web-design-guidelines` bundles its rules and says not to fetch them.
- `find-skills` helps an agent install unreviewed code, so it is optional.
- Each skill's hash is recorded in `skills.manifest.json`. A changed file fails the tests.

This was a screening by pattern search and reading, not a full audit of every data file.

## Considered

| Source | Decision |
|---|---|
| **ECC** (330 skills, 70+ agents) | Took `postgres-patterns` and `e2e-testing`. The rest is broad, often for other stacks, and too much to load |
| **Superpowers** | Took `systematic-debugging` and `verification-before-completion`. Left the full planning and test-first process: it suits longer projects, and overlaps with ours |
| **Anthropic skills** | Kept `frontend-design`. Left `webapp-testing`: it needs Python Playwright and overlaps with the MCP server |
| **Vercel agent skills** | Kept three. `vercel-composition-patterns` is optional |
| **UI/UX Pro Max** | Kept the main skill, without its test folder in installs |
| **Impeccable** | Not included. Good, but it duplicates two design skills, brings its own program and asks questions along the way. Add it yourself if you prefer it |
| **Trail of Bits skills** | Not included. Deep security work, and a share-alike licence |
| **Context7, Playwright, GitHub, Supabase, DBHub** | See [MCP.md](MCP.md) |
