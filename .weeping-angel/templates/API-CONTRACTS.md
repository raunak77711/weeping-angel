# API contracts

> Agree on this before frontend and backend split up. Changing a contract means telling the other lane first.

<!-- Copy this block:
## POST /api/reports
- **Used by:** frontend (ReportForm)
- **Auth:** none / session
- **Request:** `{ "text": string (1-500), "lat": number, "lng": number }`
- **200:** `{ "id": string, "createdAt": string (ISO 8601) }`
- **Errors:** `400 { "error": string }` when text is empty; `429` when rate limited
- **Stub:** `mocks/reports.json`
-->
