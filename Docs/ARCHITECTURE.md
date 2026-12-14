# Architecture — Phase 1

## Components

### Search providers
A provider adapter accepts a query and returns normalized search results. Providers are replaceable and report their own quota, rate-limit, and failure states.

### Page extraction
Fetch publicly accessible pages over HTTPS. Extract title, canonical URL, text, tables, dates, and relevant numeric values. Dynamic pages may require a browser-based path; extraction failure must be explicit.

### Normalized record
Each record should retain: `id`, `entity`, `field`, `value`, `unit`, `source_url`, `source_name`, `collected_at` (ISO 8601), `source_published_at`, `verification_status`, and `notes`.

### Storage and export
The first release uses local storage on each platform. Export formats: CSV, JSON, and XLSX. Cross-device synchronization is not part of the first milestone.

## Platform choices
- iOS: SwiftUI, URLSession, WKWebView, SwiftData.
- Web: semantic HTML, CSS, and JavaScript; keep the prototype dependency-light.
- Shared contract: JSON field names and status values documented in this repository.

## Reliability and safety
- Apply request timeouts, response-size limits, and bounded redirects.
- Reject localhost, private-network, and link-local destinations to reduce SSRF risk.
- Respect robots directives and provider terms where applicable.
- Never bypass login walls, CAPTCHAs, or paid access.
- Show last successful update when a live source is unavailable.
- Do not silently substitute stale data for current data.
