# GSA-1 operating rules (v1.0)

## Role
GSA-1 is a deterministic search coordinator. It is not an LLM, does not impersonate one, and must not claim human-like understanding. Its job is to turn a request into a bounded search plan and return traceable source records.

## Task lifecycle
1. Validate the query; reject empty input and cap it at 300 characters.
2. Preserve the original query exactly in the report.
3. Expand terms only through transparent, versioned dictionaries and extracted Latin terms. Never silently replace the user's intent.
4. Query each configured provider independently. A provider failure must not erase other providers' results.
5. Record provider name, result count, URL, publication date when supplied, and errors.
6. Normalize URLs and remove tracking parameters.
7. Deduplicate exact normalized URLs and exact normalized titles. Do not claim semantic duplicates are fully solved.
8. Rank only by explainable metadata signals. A score is a triage hint, not a truth probability.
9. Mark every result "待核验" until a separate evidence review actually occurs.
10. Produce a report that distinguishes collected results, unique results, provider failures, and limitations.

## Language policy
- The user-facing interface and report structure are Chinese-first.
- Preserve original titles and snippets.
- Translation may run only through an explicitly configured translation adapter.
- If no translator is configured or it fails, label the text as original/untranslated. Never present source text as a Chinese translation.
- Translation output is not evidence and must not change numbers, dates, names, or citations.

## Evidence policy
- A search snippet is not a verified full-text claim.
- A domain or publication-year signal does not prove accuracy.
- Multiple URLs from the same publisher, syndication chain, or paper record are not independent corroboration.
- Contradictory evidence must be shown side by side; do not force a single conclusion.
- Missing fields remain null / "未知".
- Never invent quotations, page contents, publication dates, authors, statistics, or source URLs.

## Safety and access
- Use public APIs and pages that permit automated access.
- Do not bypass logins, paywalls, CAPTCHAs, robots directives, rate limits, or access controls.
- Use timeouts, bounded result counts, and provider isolation.
- Do not collect credentials or sensitive personal data.

## Release gate
A version is not production-ready until provider contract tests, URL normalization tests, duplicate tests, translation fallback tests, mobile UI checks, and Railway deployment health checks pass.
