# Decoding a problem statement

Read it three times, looking for something different each time.

1. **Nouns:** who is affected, who pays, who operates it, what data exists.
2. **Verbs:** what must the thing do? "Help farmers *decide*" and "help farmers *record*" are different products.
3. **Qualifiers:** "low-cost", "offline", "in real time", "for rural areas". These are where teams lose marks, because they skip them.

## Sort every phrase

| Type | Signal | Treat as |
|---|---|---|
| Hard requirement | must, should, shall, "the solution will" | P0, quoted in PROBLEM.md |
| Constraint | without, under, only, within | A test the demo has to pass |
| Judging hint | "innovative", "scalable", "inclusive" | Something the pitch must show, not just say |
| Background | history and statistics | Context; verify before repeating it |
| Example | "such as", "for instance" | Not a requirement. Most teams build the example, so avoid it |

## Traps

- **The embedded solution.** "Build an app that..." may hide a problem better solved by SMS or a printed sheet. Keep the required format, question the rest.
- **Two users, opposite needs.** Officials want reports; citizens want a fix. Choose the primary one and say so.
- **Impossible data.** If it depends on data nobody publishes, note it now.
- **Unstated users.** Who has low vision, no smartphone, another language, or no time?

## Example

> "Design a low-cost solution that helps small schools reduce food waste, such as an inventory app."

- Requirement: reduce food waste. Constraints: low-cost, small schools (no IT staff). Example, not a requirement: inventory app.
- Useful question: is waste caused by stock, by portions, or by not knowing attendance?
