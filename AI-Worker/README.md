# AI SuperSearch Lite — Background Recovery Worker

This Worker is a small public, origin-restricted recovery endpoint used by the GitHub Pages application. It is not a second website and does not provide a separate NBA analysis screen.

## What it does

1. The browser performs one deterministic retry for temporary network, timeout, rate-limit, and server errors.
2. If the retry still fails, the browser sends a small sanitized diagnostic to POST /api/repair.
3. The Worker applies deterministic rules and may authorize at most one final retry.
4. The Worker never returns fabricated sports data, new source URLs, request parameters, or code patches.

The recovery endpoint deliberately uses no external AI provider and requires no API key. This keeps the core collector independent of model availability and avoids introducing an unregistered AI model. If the registered Qwen model is integrated later, it must be the only AI model used and must be configured separately without exposing credentials in browser code or GitHub.

The existing ESPN collector, Beijing-time schedule logic, 15-game parsing, injury matching, source audit, completeness checks, and Excel export remain in Web/app.js.

## Deploy

Deploy worker.js with Wrangler from this folder, or update the existing Cloudflare Worker named ai-supersearch-lite-repair. The public health endpoint is /health and must return JSON with ok: true even when opened directly without an Origin header.

## Security and limits

- Only the GitHub Pages origin and local development origins may call POST /api/repair.
- No API keys or external model credentials are required.
- Only small sanitized error diagnostics are accepted.
- The Worker can authorize one retry only; it cannot change URLs, parameters, data, or application code.
