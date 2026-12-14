# AI SuperSearch Lite — Background Recovery Worker

This Worker is a small, private-key-protected API relay used by the existing GitHub Pages application. It is not a second website and does not provide a separate NBA analysis screen.

## What it does

1. The browser first performs one deterministic retry for temporary network, timeout, rate-limit, and server errors.
2. If the retry still fails, the browser sends a sanitized diagnostic to POST /api/repair.
3. Groq-hosted Qwen classifies the failure and may authorize at most one more retry.
4. The Worker never returns fabricated sports data, new source URLs, code patches, or arbitrary request parameters. If it cannot safely recommend a retry, the original source failure remains visible.

The existing ESPN collector, Beijing-time schedule logic, 15-game parsing, injury matching, source audit, completeness calculation, and Excel export remain in Web/app.js.

## Deploy once

1. In Cloudflare, create or open a Worker named ai-supersearch-lite-repair.
2. Deploy the contents of worker.js (or use Wrangler from this folder).
3. In the Worker settings, add a secret named GROQ_API_KEY and paste the Groq API key there. Do not put the key in GitHub, config.js, or browser storage.
4. Confirm the Worker health URL returns JSON with ok: true.
5. Copy the Worker base URL and set it as endpoint in Web/config.js. This is a public service URL, not a secret.

## Model

Default model: qwen/qwen3.8-27b. The Worker uses the Groq OpenAI-compatible Chat Completions endpoint. Model availability and free-tier quotas are controlled by Groq and can change.

## Security and limits

- Only the GitHub Pages origin and local development origins are allowed.
- The API key exists only as a Cloudflare Worker secret.
- Only small error diagnostics are sent to the model; search queries, collected game logs, injuries, and user-entered analysis prompts are not sent.
- AI may authorize one retry only. It cannot edit source code or mark a failed fetch as successful.
