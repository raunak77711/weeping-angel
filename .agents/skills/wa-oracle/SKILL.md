---
name: wa-oracle
description: Decode a hackathon problem statement, define the user, research existing solutions and clarify constraints. Use at the start, before any idea or code exists. Not for choosing a solution (wa-genesis).
argument-hint: "[problem statement text, file or URL]"
---

# ORACLE: understand before you build

**Input:** the problem statement and the event rules. **Output:** `intel/PROBLEM.md` and `intel/RESEARCH.md`. **Time box:** about 3% of the event (90 minutes of 48 hours).

If the clock has not started, ask when the event began and run `wa clock start --at <time> --hours <n>`. If `intel/` is missing, run `wa intel`.

## Steps

1. **Check the rules first.** Is AI assistance allowed? Is pre-written code? If AI is banned or unclear, stop and say so; `.weeping-angel/MANUAL.md` is the no-AI workflow.
2. **Decode the statement** with [references/decoding.md](references/decoding.md). Paste the original text unedited, then quote each requirement.
3. **Pick one primary user** in one situation. "Farmers" is not a user. "A tenant farmer with a feature phone deciding whether to spray today" is.
4. **Research** with [references/research.md](references/research.md). Split independent questions across `wa-researcher` subagents, three at most: evidence, existing solutions, data and APIs.
5. **List constraints and judging weights.** If weights are unpublished, write "not published" and assume them equal.
6. **Surface at most five questions** only the organisers or team can answer, each with the assumption you will use meanwhile.

## Done when

- A teammate who never saw the statement can explain the problem from `PROBLEM.md` in a minute.
- Every requirement is a quote with a way to check it.
- Every claim in `RESEARCH.md` has a source, or is marked **assumption**.
- At least three existing solutions are named with where they fail this user.

End with a five-line summary and the open questions. Do not propose solutions. Next: `wa-genesis`.
