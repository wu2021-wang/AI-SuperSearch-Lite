# GSA-1 — Global Search Agent

GSA-1 is a lightweight, rule-driven research agent. It does **not** call an LLM or any external AI model. It plans searches, queries public data providers, normalizes and deduplicates results, scores source metadata, and produces a Chinese-first evidence report.

## Current MVP
- Python standard library only; no model weights, AI API, database, or paid service required.
- Providers: Wikipedia, Crossref, OpenAlex, and GDELT (each fails independently).
- Query expansion using deterministic bilingual/domain dictionaries.
- URL normalization, title/content fingerprint deduplication, source/date metadata, simple quality signals.
- Mobile-friendly Chinese web UI and JSON report endpoint.
- Optional translation adapter via `TRANSLATE_URL` (LibreTranslate-compatible). Without a configured translation service, original foreign-language text is preserved and explicitly marked as not translated. GSA-1 does not pretend dictionary substitutions are reliable translation.

## Run locally
```bash
python main.py
```
Open http://localhost:8080

## Railway
Deploy this folder as the service root, using the included Dockerfile. The process listens on Railway's `PORT`.

## Endpoints
- `GET /` — interface
- `GET /api/search?q=...` — search and evidence report
- `GET /health` — health check

## Guardrails
- No fabricated sources, quotations, dates, or facts.
- Failed provider requests remain visible in provider status.
- Search snippets are not represented as full-page verification.
- Similar/duplicated results are not counted as independent corroboration.
- Unknown or unavailable fields stay unknown.
- Only public provider APIs are queried; no login bypass, paywall bypass, or access-control circumvention.
- Translation is clearly labelled. An unavailable translator never silently produces fake Chinese text.

## Important limitation
This is a deterministic research assistant, not a general-purpose language model. It can automate collection and structured synthesis, but cannot match an LLM's open-ended semantic understanding. Provider coverage and rate limits vary.
