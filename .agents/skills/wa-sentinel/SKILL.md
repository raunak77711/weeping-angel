---
name: wa-sentinel
description: Verify a hackathon build by running tests, reviewing code, checking security and walking the demo path. Use before calling anything complete, before merging big changes, and after P0 is built.
argument-hint: "[branch, path or feature; default: everything since the last check]"
---

# SENTINEL: find it before the judges do

**Input:** running code and REQUIREMENTS.md. **Output:** a ranked list of problems with evidence, fixes for the worst, honest statuses in TASKS.md.

## Steps

1. `wa check`. Read the real output. `skip` means unverified.
2. **Walk the demo path** in a browser as the primary user, on the deployed URL if there is one. Then walk it badly: empty input, double click, back button, slow network, phone width.
3. **Compare with P0.** For each "done when", did you *see* it happen? If not, set the task to `partial` or `unverified`.
4. **Review** in parallel if the change is large: `wa-tester` for behaviour, `wa-security` with [references/security.md](references/security.md).
5. **Rank** using the table below and fix the top items. Hand anything mysterious to `wa-phoenix`.
6. **Re-run** the check that found each problem. Then close tasks with `wa task done`.

| Severity | Meaning | Action |
|---|---|---|
| S1 | Breaks the demo path, leaks data or keys | Fix now |
| S2 | Breaks a P0 row off the demo path, or excludes users (keyboard, contrast) | Fix before freeze |
| S3 | Everything else | One line in TASKS.md as P2. Move on |

## Testing that pays off in 48 hours

One end-to-end test of the demo path, unit tests for logic that calculates or decides, and one test per bug fixed. Skip coverage targets and snapshot tests.

## Report format

`S1 src/api/report.ts:42: empty text returns 500. Seen: curl ... gives 500. Expected: 400 (contract).`

List what you did **not** check. Never write "all good" without the commands that show it.
