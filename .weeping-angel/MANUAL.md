# Manual mode: the same discipline, no AI

Some events ban AI assistance. **Read the rules first. If they are unclear, ask the organisers in writing.** Do not use AI for "just the pitch" unless the rules allow it.

Install without any agents, skills, hooks or MCP servers:

```
sh setup.sh --target ../my-app --git-init --manual
```

You get the `intel/` templates and the `wa` command. `wa` is ordinary local code: it never calls a model or the network. If pre-written tooling is banned too, print this page and use paper.

`wa` below means `node .weeping-angel/wa.mjs`.

## The schedule (scales with `wa clock start --hours <n>`)

| Hours | Everyone does | Leave this phase when |
|---|---|---|
| 0-3 | Read the statement aloud three times. Fill in PROBLEM.md. Each person writes 3 ideas alone, then share | One idea chosen, reason in DECISIONS.md |
| 3-6 | Write the demo moment. List P0. Draw the data model. Agree API contracts | Two people can start without questions |
| 6-28 | Build in lanes. Skeleton deployed by hour 8. Merge at least every 3 hours | The demo path works with real parts |
| 28-36 | Merge everything, test, deploy, try it on the presenting machine | Works three times in a row |
| 36-42 | Fix what confused a person who had never seen it | No S1 or S2 problems left |
| 42-48 | Freeze. Record the backup video. Rehearse three times. Submit two hours early | Confirmation page saved |

## Choosing an idea

Score 1 to 5 without talking, then reveal together: impact 30%, originality 25%, feasibility 25%, demo strength 20%. A feasibility of 1 or 2 is a veto. Discuss only the scores that differ by two or more.

## Every three hours, standing up, ten minutes

1. `wa clock` and `wa task list`.
2. If we stopped now, could we demo? If not, everyone works on P0.
3. What is blocked, who owns it, and when do we switch to plan B?
4. What do we cut?

## Working side by side

```
wa task add "Report form saves offline" --pri P0 --lane frontend --est 3
wa task claim T3 --owner asha
wa worktree add T3
wa check
wa task done T3 --run "npm test"
```

`done` needs proof. `partial` and `unverified` are honest answers.

## Judging yourselves

Ask someone outside the team to use it without help. Say nothing and write down where they stop. Then ask them what it does, in one sentence. If the sentence is wrong, fix the first screen before anything else.

## Before submitting

Live link in a private window. Fresh clone follows the README. `wa secrets` is clean. Video plays while signed out. Names are spelled right. Credits and disclosures are complete.
