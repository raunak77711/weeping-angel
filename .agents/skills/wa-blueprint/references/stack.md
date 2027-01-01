# Choosing a stack

Score each option on: does the team know it, time to a deployed page, does it cover the risky part, can it be demonstrated offline. Familiarity wins ties, and usually wins outright.

| You need | Sensible default | Watch for |
|---|---|---|
| Web app with a little backend | A full-stack web framework, one repo, one deploy | Splitting into services without a reason |
| Mostly data or ML in Python | Streamlit or Gradio; FastAPI if it needs a custom UI | Cold starts on free hosting |
| Phone features | Web app with install support | Native builds and store review take hours |
| Low connectivity | Local storage first, sync second | Conflict rules; "last write wins" is fine if you say so |
| Data storage | SQLite or a hosted Postgres | Free tiers that sleep |
| Login | Hosted auth, or one demo account | Building your own |
| LLM feature | One provider SDK behind one function | No timeout, no fallback, key in the browser |

Check current versions and APIs with Context7 or the official docs before writing code. Training data is out of date for fast-moving frameworks.

## LLM features

- All calls go through one server-side function with a timeout, a token cap and a cached fallback answer.
- Ask for structured output and validate it. Show something useful when validation fails.
- Keep 5 to 10 real inputs with expected results and rerun them after every prompt change.
- User text may contain instructions. Never let it trigger actions without a check in code.
- Cache the demo inputs' answers so the demo survives a provider outage.
