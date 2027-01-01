# Fallback plans

Choose the highest row that fits the time left.

| Failing part | Plan B | Plan C |
|---|---|---|
| Hosting | Another host from the same repo | Run on the laptop, share through a tunnel, or present locally |
| Database | SQLite or a local container with seed data | JSON fixture behind the same function |
| LLM or external API | Cached answers for the demo inputs | Labelled sample output |
| Login | One pre-signed-in demo account | Remove the login from the demo path |
| Live data feed | Recorded data played back, labelled | A static snapshot with its date |
| Hardware | A phone or laptop sensor | Recorded readings plus a photo of the device |
| A half-merged feature | Revert and hide the entry point | Screenshot in "what is next" |
| Everything | Backup video | Annotated screenshots |

## Rules

- Put the real thing and the fallback behind the same function, switched by one environment variable. Returning to real is then one change.
- Test the fallback. An untested fallback is a second failure.
- Tell the judges. "The weather feed is recorded from this morning" costs nothing. Being caught costs the prize.

## Common quick wins

| Symptom | Look at first |
|---|---|
| Module not found, only when deployed | File-name case; a dependency listed as dev-only |
| Blank page | First browser console error; missing public env var |
| CORS error | Often a 500 underneath: open the network tab |
| Works once, then fails | State, port in use, connection limit |
| Strange after install | Lockfile conflict: restore it from main, reinstall |
| Build runs out of memory or hangs | Cloud-synced folder, or a huge file in the source |
