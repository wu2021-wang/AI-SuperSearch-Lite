# Roadmap

## Phase 1 — Repository and Web Beta
- [x] Establish project overview and data-quality rules.
- [x] Add responsive Web interface.
- [x] Connect Wikipedia and Crossref public search APIs.
- [x] Add local save and CSV export.
- [ ] Execute browser smoke tests and add automated tests.

## Phase 2 — Search and extraction
- [ ] Add replaceable provider adapters and provider health reporting.
- [ ] Add user-submitted public URL extraction with safe fetch limits.
- [ ] Add structured table extraction and source-position references.
- [ ] Add JSON export and importable project files.

## Phase 3 — NBA data collection
- [ ] Beijing-time next-24-hour schedule selection.
- [ ] NBA team selector plus manual custom-team entry.
- [ ] Last 15 completed games with the agreed nine fields.
- [ ] Separate injury report with source update timestamps.
- [ ] Four-sheet Excel workbook: games, injuries, source audit, completeness.
- [ ] Source reconciliation, missing-data handling, and coverage report.

## Phase 4 — iOS application
- [ ] SwiftUI application shell.
- [ ] Shared record schema and provider adapters.
- [ ] Local persistence and CSV/XLSX export.
- [ ] TestFlight / App Store build and signing process.

## Deployment and cost
The Web Beta is designed for static hosting. Public APIs can impose quotas or change availability. No paid API or server is required by the current prototype. A server-side proxy, if later needed, must be separately deployed and must not expose secret keys in browser code.
