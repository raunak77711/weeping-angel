---
name: wa-showtime
description: Prepare a hackathon pitch, demo script, slide content and answers to likely judge questions. Use from the refinement phase onward, or whenever the story needs work.
argument-hint: "[pitch length in minutes]"
---

# SHOWTIME: make them remember one thing

**Input:** PROBLEM, RESEARCH, REQUIREMENTS, and the app as it *actually* runs. **Output:** `intel/PITCH.md`, `intel/DEMO.md`, slide content.

Ask for the time limit, format (live, video or both) and who speaks, unless PROBLEM.md says.

## Steps

1. **Use the app yourself first.** Write only about what you saw working.
2. **Find the one sentence** a judge should repeat to another judge.
3. **Write the story** with [references/story.md](references/story.md), with `wa-pitcher` if the main session is busy.
4. **Script the demo** with [references/demo.md](references/demo.md). The demo gets half the time or more.
5. **Slides:** six at most, one idea each, readable from the back row. Draft the content; build the file only if asked.
6. **Prepare Q&A:** run `wa-judgement pitch`, then write answers of under 30 seconds. Include the question you fear most.
7. **Rehearse** aloud with a timer, three times or more. Cut until it ends 10% early. Humans do this; you keep the timings.

## Honesty check before finishing

- [ ] Every number has a source in RESEARCH.md, or we measured it
- [ ] Simulated parts are named as simulated
- [ ] No invented users, quotes, partners or traction
- [ ] AI assistance and third-party work are disclosed as the rules require

Next: `wa-submit`.
