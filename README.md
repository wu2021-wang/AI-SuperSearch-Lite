# AI SuperSearch Lite

A free-first public-information search, collection, verification, and export project for Web and iOS.

## Current status

**Web Beta implemented:** the browser interface can query Wikipedia and Crossref public APIs in parallel, show source-labeled results, save records locally, and export CSV. Provider failures are reported independently.

This is not yet a universal search engine or a production-ready release. The current Web Beta does not yet crawl arbitrary URLs, perform automated fact verification, or synchronize across devices. The NBA collector now has an initial ESPN public-data integration; browser/API availability and field coverage still require live verification.

## Product principles

- Free-first; no paid API is required by the current Web Beta.
- Optional NBA AI analysis runs through a separate Cloudflare Worker and a Groq-hosted free-tier model; the API key is never stored in browser code.
- Preserve source URLs and collection timestamps.
- Missing values remain `Unknown` / `待核验`; never fabricate.
- Conflicting source values remain visible.
- Respect provider terms, licensing, robots directives, and access controls.

## Platforms

- **Web:** responsive browser application in `Web/`.
- **iOS:** initial SwiftUI search/save/CSV-export source prototype in `iOS/Sources/`; an Xcode project, build, and device test are still pending.
- Current saved searches are local to the browser. No cross-device sync or backend is included yet.

## Run the Web Beta

Because browser security can block some local-file requests, serve the repository through a static HTTP server or deploy the `Web/` directory to a static host. Open `Web/index.html`.

Select Wikipedia and/or Crossref, enter a query, and press Search. Results can be saved on the current device and exported as CSV.

## NBA AI analysis

The optional NBA AI panel reads the currently collected game logs, injury records, completeness metrics, and source audit from the browser session. It supports recent-form analysis, matchup analysis, injury/rotation impact, data-quality audit, and pregame synthesis. The model is instructed not to invent missing values, player availability, probabilities, or sources; it must distinguish evidence from inference and keep market odds out of its analysis inputs. The AI output is research assistance, not a betting recommendation.

Deploy the separate Worker in [AI-Worker/README.md](AI-Worker/README.md), then paste its URL into the NBA AI panel. The browser sends the collected dataset and optional question to Groq through that Worker. Do not send API keys or sensitive personal information.

## NBA collection specification

The agreed NBA module is documented in [NBA data template](Docs/NBA-DATA-TEMPLATE.md). It requires:
- Teams with games in the next 24 hours, calculated strictly in `Asia/Shanghai`.
- Manual custom-team entry.
- The latest 15 completed games with the nine agreed fields.
- A separate injury sheet.
- Source audit and collection-completeness sheets.

**NBA Web collection (initial implementation):** the page can query ESPN's public Site API for the Beijing-time next-24-hour schedule, select scheduled NBA teams, request team schedules and game summaries for recent completed games, request the league injury endpoint, and export four Excel-compatible worksheets (game data, injuries, source audit, completeness). The browser labels missing fields as `待核验`, reports request failures, and does not infer unavailable statistics. Manual custom-team input is supported, but a non-NBA team will normally remain unmatched unless ESPN exposes a corresponding schedule. ESPN endpoints are unofficial public interfaces and may change, rate-limit, or fail; no production guarantee is made. The workbook is SpreadsheetML XML saved with an `.xls` extension for Excel compatibility, not a native OOXML `.xlsx` file.

## Documentation

- [Architecture](Docs/ARCHITECTURE.md)
- [Data quality rules](Docs/DATA-RULES.md)
- [Web Beta test plan](Docs/TEST-PLAN.md)
- [Roadmap](Docs/ROADMAP.md)
- [Security policy](SECURITY.md)

## Licensing

No repository-wide license has been selected yet. Provider content remains subject to each source's own terms and licenses.
