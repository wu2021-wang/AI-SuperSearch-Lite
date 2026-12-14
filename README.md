# AI SuperSearch Lite

A free-first public-information search, collection, verification, and export project for Web and iOS.

## Current status

**Web Beta implemented:** the browser interface can query Wikipedia and Crossref public APIs in parallel, show source-labeled results, save records locally, and export CSV. Provider failures are reported independently.

This is not yet a universal search engine or a production-ready release. The current Web Beta does not yet crawl arbitrary URLs, perform automated fact verification, synchronize across devices, or collect NBA statistics and injuries.

## Product principles

- Free-first; no paid API is required by the current Web Beta.
- No built-in LLM inference. The product collects source-linked material for user review or downstream analysis.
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

## NBA collection specification

The agreed NBA module is documented in [NBA data template](Docs/NBA-DATA-TEMPLATE.md). It requires:
- Teams with games in the next 24 hours, calculated strictly in `Asia/Shanghai`.
- Manual custom-team entry.
- The latest 15 completed games with the nine agreed fields.
- A separate injury sheet.
- Source audit and collection-completeness sheets.

**NBA live collection is not implemented yet.** The app must not present placeholder or stale data as live.

## Documentation

- [Architecture](Docs/ARCHITECTURE.md)
- [Data quality rules](Docs/DATA-RULES.md)
- [Web Beta test plan](Docs/TEST-PLAN.md)
- [Roadmap](Docs/ROADMAP.md)
- [Security policy](SECURITY.md)

## Licensing

No repository-wide license has been selected yet. Provider content remains subject to each source's own terms and licenses.
