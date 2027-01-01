# Hackathon day: quick start

Print this page. `wa` means `node .weeping-angel/wa.mjs`. In Codex, type `$` where it says `/`.

## The week before

- [ ] Read the rules: is AI allowed, is prepared tooling allowed, what must be disclosed?
- [ ] Everyone runs `setup` into a throwaway project, and `wa doctor` says Ready
- [ ] `npx playwright install chromium`
- [ ] Accounts for hosting, database and AI provider work, with spending limits
- [ ] One practice hour with a problem from `bench/problems/`

Do not prepare the product itself. Most rules forbid it.

## Hour 0

```bash
sh setup.sh --target ../our-app --git-init --start
cd ../our-app && git add -A && git commit -m "Set up Weeping Angel"
```

Set `teamSize` in `.weeping-angel/config.json`. Push, and let everyone clone. Then one person runs `/wa-oracle` with the statement, while the others read it on paper.

## The run

| Hour | Do | Do not go on until |
|---|---|---|
| 0-1.5 | `/wa-oracle` | You can name the user and the constraints without looking |
| 1.5-3 | Write your own ideas, **then** `/wa-genesis` | The team chose, and DECISIONS.md says why |
| 3-6 | `/wa-blueprint` | `wa task lint` passes and `wa clock` is within capacity |
| 6-8 | Walking skeleton | A public URL works |
| 8-28 | `/wa-forge`, one task at a time each | All P0 tasks are done, with proof |
| 28-36 | `/wa-sentinel` | The demo works three times in a row on the live URL |
| 36-42 | `/wa-judgement`, fix the top three | A stranger can use it |
| 42 | **Freeze:** `/wa-chronos freeze`, record the backup video | The commit is tagged |
| 42-46 | `/wa-showtime`, rehearse three times | It ends 10% early |
| 46 | `/wa-submit`, and a person submits | Confirmation page saved |

## Every three hours

`wa clock`, then `wa task list`, then ask: **could we demo right now?** If not, everyone works on P0.

## Commands worth knowing

```bash
wa status                                   # where are we?
wa task next                                # what can I start?
wa task claim T3 --owner asha               # mine
wa worktree add T3                          # my own copy to work in
wa check                                    # secrets, lint, types, tests, build
wa task done T3 --run "npm test"            # proven
wa task set T3 blocked --note "no API key"  # stuck
wa handoff                                  # before you sleep
```

## Emergencies

| | |
|---|---|
| It broke | `/wa-phoenix`, and paste the error. Commit your work first |
| We are late | `/wa-chronos` |
| The agent is confused | `wa handoff`, start a new session, `/wa-context` |
| A key was pushed | Revoke it **now**. Deleting the commit is not enough |
| The network died | Use the local copy and the backup video. That is what they are for |
