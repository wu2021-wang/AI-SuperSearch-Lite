# GSA-1 — Global Search Agent

GSA-1 is a lightweight, rule-driven research assistant. It does **not** call an LLM or any external AI model.

## Deploy on Cloudflare Pages
1. Open Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select repository `wu2021-wang/AI-SuperSearch-Lite`.
3. Choose branch `gsa-1`.
4. Set **Root directory** to `GSA-1`.
5. Leave **Build command** empty / none.
6. Set **Build output directory** to `.`.
7. Click **Save and Deploy**.

Cloudflare Pages automatically detects `functions/api/search.js` and `functions/api/health.js`; the search endpoint is served at `/api/search?q=...`. No separate Railway service, model API, or secret is required.

## Current MVP
- Providers: Wikipedia, Crossref, OpenAlex, and GDELT (each fails independently).
- Deterministic bilingual query expansion, URL normalization, title deduplication, source/date metadata, and simple quality signals.
- Mobile-friendly Chinese web interface.
- Failed provider requests remain visible in provider status.
- Every result is marked **待核验**; quality signals are not truth probabilities.
- Foreign-language content is preserved as original text until a translation service is configured. No fake translations.
- Search results are metadata/snippets, not verified full-page extraction.

## Original Python version
The Python standard-library server remains available for local/Docker use:
```bash
python main.py
```

## Guardrails
No fabricated sources, quotations, dates, or facts. Public provider APIs only; no login bypass, paywall bypass, CAPTCHA bypass, or access-control circumvention. Provider coverage and rate limits vary.
