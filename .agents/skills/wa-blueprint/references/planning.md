# Planning against the deadline

## Order

1. **T1, walking skeleton:** one page, one API call, one database read, deployed to a public URL. Before hour 8 of 48.
2. **T2, contracts and stubs,** so lanes can separate.
3. **The P0 path,** end to end and ugly.
4. **Riskiest remaining part** next, while there is time for plan B.
5. P1 by value per hour. P2 last.

## A good task

- One owner, one lane, 1 to 3 hours. Split anything longer.
- The title says the outcome: "Report form saves offline", not "Work on form".
- Depends only on what it cannot stub.
- Has a command or action that proves it.

```
wa task add "Skeleton deployed with one live API call" --pri P0 --lane backend --est 2
wa task add "Report form saves offline" --pri P0 --lane frontend --est 3 --deps T1
```

## Dividing work

| Team | Lanes |
|---|---|
| 1 | One lane, strictly P0 first. Pitch starts at half time |
| 2 | Frontend + pitch / backend + deploy |
| 3 | Frontend / backend + data / research, test, pitch |
| 4 | Frontend / backend / AI or data / integration, test, pitch |
| 5+ | As for 4, plus a dedicated tester. Do not add a fifth builder |

- Ask people what they have built before. Do not guess from job titles.
- One person owns integration and the deployed URL from the start.
- One person owns the pitch from the start, even part time.
- Plan sleep. Capacity already assumes 60% focus (`focusFactor` in `.weeping-angel/config.json`).
- Keep the last phase free of feature tasks.
