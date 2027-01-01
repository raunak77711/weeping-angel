# Integration

Integrate early and often. The usual hackathon failure is four working parts at hour 40.

## Merge order

1. Schema and shared types. 2. Backend. 3. Frontend. 4. Polish.

For each branch:

1. In the worktree, merge the current main and fix conflicts there, not on main.
2. Run `wa check` in the worktree.
3. Merge to main. Start the app. Walk the demo path by hand or with Playwright.
4. Broken and not obvious within 10 minutes? Revert the merge, main stays green, and the task goes back to `partial`.
5. `wa worktree remove T3`.

## Contract check

Before merging two sides of an API, call the real endpoint and compare it with API-CONTRACTS.md: field names, null versus missing, date format, error shape, auth header. Most integration bugs are one of these five.

## Checkpoints for a 48-hour event

| Hour | Must be true |
|---|---|
| 8 | Skeleton deployed, and everyone has run it locally |
| 16 | P0 path works end to end with stubs |
| 24 | P0 path works with real parts |
| 28 | All P0 merged. Nothing big starts after this |
| 36 | Deployed, tested on the presenting device |
