# Data Quality and Provenance Rules

## Record contract
Every collected item must retain:
- Stable source-specific identifier when available
- Title and extracted summary
- Canonical source URL
- Source/provider name
- Collection timestamp in ISO 8601 UTC
- Source publication/update timestamp when supplied
- Verification state: `unverified`, `verified`, `conflict`, or `unavailable`

## Non-negotiable rules
1. Search-result presence is not proof that a claim is true.
2. Never fill missing fields with estimates or model-generated guesses.
3. Preserve conflicting source values independently.
4. Distinguish source-reported values from derived calculations.
5. Label cached data and show its last successful collection time.
6. Never silently treat a failed provider as an empty successful result.

## Current Web Beta
The current browser app searches:
- Wikipedia's public MediaWiki search API.
- Crossref's public scholarly metadata API.

These are two specific public sources, not a universal web search engine. They may return different kinds of results and may be rate-limited or temporarily unavailable. The UI reports partial provider failures.

The current app stores saved search results in the current browser's localStorage. Data is not synchronized between devices or uploaded to a project server.

## Export
CSV exports include title, snippet, source, source URL, and collection timestamp. UTF-8 BOM is included for spreadsheet compatibility.

## Source-specific attribution
Respect each provider's terms, licensing, and attribution requirements when redistributing extracted content. Store source URLs with exported records.
