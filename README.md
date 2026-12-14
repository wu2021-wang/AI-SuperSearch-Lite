# AI SuperSearch Lite

A free-first, multi-source search and data collection tool for iOS and Web.

## Product scope

- Search across replaceable public search providers.
- Fetch accessible public web pages and extract structured information.
- Preserve source URLs, collection timestamps, verification status, and conflicts.
- Save results locally and export CSV, JSON, and Excel-compatible workbooks.
- No built-in LLM inference is required; collected data is intended for review or downstream analysis.

## Platforms

- **iOS:** SwiftUI application.
- **Web:** lightweight responsive web interface / PWA.
- **Cost policy:** free-first. Provider quotas, rate limits, and availability must be shown honestly.

## First milestone

1. Establish shared data contracts and source-audit rules.
2. Build the Web prototype and iOS app shell.
3. Add provider adapters behind a common search interface.
4. Implement structured collection, validation, and export.

## NBA collection template

The initial template collects each selected team's most recent 15 games and current injury information. The team picker should list NBA teams with games in the next 24 hours, using **China Standard Time (Asia/Shanghai)**, and also allow manual entry of a non-NBA team.

See [NBA data template](Docs/NBA-DATA-TEMPLATE.md).

## Data integrity rules

- Never invent missing values. Use `Unknown` / `待核验`.
- Keep conflicting source values side by side.
- Record the source URL and collection time for every collected item.
- Distinguish source-reported facts from derived calculations.
- Do not bypass authentication, CAPTCHAs, paywalls, or access controls.

## Repository layout

- `Web/` — web prototype
- `iOS/` — native iOS app shell and implementation notes
- `Docs/` — architecture, data rules, and templates
