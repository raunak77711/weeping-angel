# Build status

Updated 1 January 2027. **Done** means there is evidence in the last column.

| Phase | Status | Evidence |
|---|---|---|
| 1. Audit and inventory | Done | [docs/AUDIT.md](docs/AUDIT.md) |
| 2. Architecture and plan | Done | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| 3. Existing resources | Done | 10 skills pinned and hashed in `skills.manifest.json`; `npm run sync:check` |
| 4. Agents and skills | Done | 12 agents, 12 skills; seen by both real programs |
| 5. Shared context and workflows | Done | 12 templates, `wa` command; tests |
| 6. MCP and hooks | Done | Hooks fired in both programs; database server refused a delete |
| 7. Portable installation | Partly | Windows 11 and Ubuntu (WSL, Node 18) tested. macOS **unverified** |
| 8. Testing and benchmarks | Partly | 38 of 38 tests on Windows and Ubuntu; two problems compared with and without. Full event **not done**. [docs/BENCHMARKS.md](docs/BENCHMARKS.md) |
| 9. Documentation and review | Done | Links and names checked by a test |

## Decisions

| Decision | Why |
|---|---|
| Real copies, not links, for `.claude/skills` | Links break in clones and on Windows. A test catches drift |
| 12 workflow skills with reference files, not 28 skills | Every skill name and description costs context in each session |
| 12 agents for 17 roles | Overlapping roles merged. The orchestrator is the main session |
| Routing table in the rules file | Codex no longer shows skill descriptions to the model |
| Node without dependencies | One language for hooks, installer and tests on three systems |
| No `allow` rules are ever installed | `wa task done --run` can run any command, so allowing `wa` would allow everything. An early draft had this mistake |
| Live hook settings are only created in target projects | Cloning the framework should not change how an agent behaves in it |
| Quality checks on request, not after each edit | Speed, and no loops |

## Found and fixed while testing

| Problem | Fix |
|---|---|
| Git root was the home folder | Own repository; `doctor` now detects this case |
| Each hook started Git many times (6.7 s on an overloaded laptop) | Result is remembered; about 0.3 s over an empty Node start |
| The plan said "0.0h over" when it fitted exactly | Small tolerance, with a test |
| Benchmark runs inside this repo would have loaded its rules in both arms | Runs moved outside |
| `./setup.sh` would fail on Linux and macOS: files committed from Windows are not executable | Instructions now say `sh setup.sh` |
| One judge pass marked a plan item wrongly | Majority of three passes |
| Database server needs a full path for SQLite | Noted; Postgres and others are unaffected |

## Blockers

None for use on Windows or Linux.

## Open

- [ ] Run the tests on macOS (CI is ready in `.github/workflows/ci.yml`)
- [ ] A full workflow with a live Codex model
- [ ] A rehearsal by a real team
- [ ] Choose a licence for this repository
- [ ] Decide whether to delete `ui-ux-pro-max-skill/` (ignored by Git, not needed)
