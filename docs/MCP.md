# MCP servers

Two are on by default. Every extra server adds tools the model must consider, so add others only when a task needs them.

```bash
node .weeping-angel/wa.mjs mcp list
node .weeping-angel/wa.mjs mcp enable github     # both platforms at once
node .weeping-angel/wa.mjs mcp disable github
```

| Server | Default | Gives you | Needs | Limits we set |
|---|---|---|---|---|
| `context7` | on | Current library documentation | Nothing | Hosted by Context7, so its version is not pinned. Your queries go to them |
| `playwright` | on | A real browser for checks and screenshots | Node. First use may download a browser | Version pinned, headless, fresh profile each run |
| `github` | off | Issues, pull requests, CI results | `GITHUB_PAT` | GitHub's read-only endpoint |
| `supabase` | off | Schema, logs, queries | Browser sign-in | `read_only=true` |
| `database` | off | Any SQL database, through DBHub | `DATABASE_URL` | Version pinned, read-only, 200 rows |

## Credentials

Variables are read from the environment that started the agent. Names are listed in `.weeping-angel/env.example`. Configuration files hold only names, never values.

- **GitHub:** a fine-grained token for the one repository, read access, expiring the day after the event.
- **Database:** a read-only account. The server's read-only setting is a second guard, not a replacement for permissions.

## Choices we made

- **Web research:** Claude Code and Codex both have web search, so there is no research server.
- **Writing to GitHub:** use `git` and `gh`, where approval prompts apply.
- **`@modelcontextprotocol/server-postgres`:** rejected. It is archived and its npm page says it is unmaintained.
- To add your own, edit `.weeping-angel/mcp.json` and run `wa mcp enable <name>`.
