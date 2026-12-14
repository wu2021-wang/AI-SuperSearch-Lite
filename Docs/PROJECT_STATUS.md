# AI SuperSearch Lite — Project Status

## Product scope
A free-first tool for searching, collecting, verifying, organizing, and exporting public data. It does not perform LLM-based prediction or analysis; collected data is intended for use by other analysis tools.

## First milestone
- Establish the iOS app and web management project structure.
- Define a provider-based search interface that can support multiple public/free sources.
- Preserve source URLs, collection timestamps, extraction details, and verification status.
- Support structured records and CSV, JSON, and Excel export where feasible.

## NBA collection template
- Collect each selected team's most recent 15 games.
- Core fields: team, game date, opponent, points for, points against, rebounds, assists, field-goal percentage, and three-point percentage.
- Keep injury information in a separate worksheet or dataset.
- Offer NBA teams scheduled to play within the next 24 hours, calculated strictly in Beijing time, plus a manual custom-team entry.
- Record source URLs, retrieval timestamps, and verification status. Missing or conflicting values must be marked for review, never guessed.

## Data integrity rules
- Keep source provenance for every collected record.
- Distinguish confirmed values, conflicting values, unavailable values, and failed requests.
- Do not present stale cached schedules as live results after a source failure.
- Respect authentication, access controls, rate limits, and site terms; do not bypass CAPTCHAs or paywalls.

## Initial platform direction
- iOS: SwiftUI and native networking/storage APIs.
- Web: lightweight static web app/PWA.
- Prefer free and open-source components; do not require paid API keys for the initial skeleton.
- Cross-device synchronization and server infrastructure are out of scope for the first milestone.
