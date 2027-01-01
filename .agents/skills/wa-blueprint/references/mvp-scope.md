# Scoping and prioritising

**MVP here means the smallest thing that makes the demo moment real for the primary user.** It is not a small version of everything.

1. Write the demo moment in one sentence.
2. List what must exist for it to happen. That is P0. Nothing else is.
3. For every other feature, ask: would a judge's score change if this were missing?

| Pri | Test | Share of effort |
|---|---|---|
| P0 | Without it the demo fails or a hard requirement is unmet | At most 60% |
| P1 | Raises a judging criterion noticeably | About 30% |
| P2 | Nice; cut without discussion | What is left |

## Usually not P0

Sign-up and password reset (use one demo account), settings, admin panels, notifications, multiple languages (unless the problem is language), dark mode, profile pages.

## Usually forgotten, and P0

Seed data that looks real, the empty state, one error state, working on the presenter's screen size, deployment.

## Write "done when" as something you can see

- Weak: "Reports work."
- Strong: "Submitting a photo with no signal shows 'saved', and it appears on the map within 10 seconds of reconnecting."

## Faking

Simulating a sensor, a partner system or a slow job is fine. Record it under "Real, simulated, or faked" and say it on stage. Presenting it as real can disqualify you.
