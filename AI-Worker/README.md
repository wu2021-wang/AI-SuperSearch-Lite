# AI SuperSearch Lite · Cloudflare Worker

This is a separate Worker for the AI helper. It does not modify or depend on the existing Wwyhwm Worker.

## Model

- Provider: GroqCloud
- Model: `qwen/qwen3.8-27b`
- Endpoint: `https://api.groq.com/openai/v1/chat/completions`
- The model ID is fixed server-side; the browser cannot select an arbitrary upstream URL or model.

## Deploy

1. Install Wrangler and authenticate: `npx wrangler login`.
2. From this directory run: `npx wrangler secret put GROQ_API_KEY`.
3. Paste the Groq API key into the terminal prompt (do not commit it, put it in chat, or add it to source files).
4. Deploy: `npx wrangler deploy`.
5. Copy the generated `https://...workers.dev` URL into the AI Assistant service-address field on the GitHub Pages site.

Alternatively, create a Worker in the Cloudflare dashboard, paste `worker.js`, and add a Worker Secret named `GROQ_API_KEY`. The Worker must be deployed separately; committing this source does not deploy it.

## Routes

- `GET /health`: health check
- `POST /api/ai`: `{ "mode": "translate|correct|factcheck|answer", "language": "auto|zh-en|en-zh|ja-zh|zh-ja|custom", "input": "..." }`

## Security and limits

- API key is read only from the Cloudflare Worker Secret binding `GROQ_API_KEY`.
- CORS allows the project's GitHub Pages origin and localhost development origins.
- Request body is limited to 12,000 characters; model output is capped at 1,800 tokens.
- CORS is not authentication. A public Worker URL can still be called outside the browser by a determined client; monitor Groq usage and set account spend/usage controls where available.
- User input is sent to Groq for inference. Do not submit passwords, API keys, identity numbers, or sensitive personal data.
- Free model availability and quotas can change. Check the Groq Console's Limits page.
