# Cutting features

Cut in this order:

1. P2, all of it, as soon as you are over capacity.
2. P1 that is not started, lowest judging value first.
3. P1 in progress with more than half the estimate left.
4. **Breadth of a P0:** one language, one region, one role, one happy path.
5. **Depth of a P0:** simulate the far end and label it.

Never cut: the demo moment, deployment, rehearsal, sleep before the pitch.

Before cutting, say what it costs with a judge. Half-finished is worse than absent: remove its button too.

# Feature freeze

Default: the start of the last phase (hour 42 of 48).

**Freeze means** no new features, dependencies, schema changes, refactors or upgrades. Allowed: fixes for S1 and S2, copy, demo data, pitch.

Checklist:

- [ ] `wa check` result recorded, with failures listed
- [ ] Deployed URL tested in a private window on another device
- [ ] `git tag demo-v1` on the exact commit shown
- [ ] Unfinished features hidden
- [ ] Backup video recorded **now**, while it works
- [ ] Demo data reset steps written in DEMO.md
- [ ] Every open task set to `cut`, or clearly a fix

After freeze each fix gets its own commit and a repeat of the demo path. If a fix makes things worse, return to the tag.

If someone asks for "just one small feature", show them this list and the time left.
