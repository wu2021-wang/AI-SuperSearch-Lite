# NBA AI Analyst Worker

Independent Cloudflare Worker for the NBA AI panel. It does not modify the existing Wwyhwm Worker.

## Model
- Provider: Groq
- Model: `qwen/qwen3.8-27b`
- Chat endpoint: `https://api.groq.com/openai/v1/chat/completions`

## Deploy
1. Install Wrangler and sign in: `npx wrangler login`.
2. From this directory, set the secret: `npx wrangler secret put GROQ_API_KEY`.
3. Paste your Groq API key only into the terminal prompt. Never commit it or paste it into chat.
4. Deploy: `npx wrangler deploy`.
5. Paste the generated `workers.dev` URL into the NBA AI panel in the website.

Alternatively create a Worker in Cloudflare Dashboard, paste `worker.js`, and add a Secret named `GROQ_API_KEY`. Deploy separately; GitHub Pages cannot deploy this Worker automatically.

## API
- `GET /health`
- `POST /api/nba-analysis` with task, focus, optional question, and the browser-collected NBA data.

## Safeguards
- Key is only read from Cloudflare Secret `GROQ_API_KEY`.
- CORS allows the GitHub Pages origin and localhost development.
- The model ID is fixed server-side.
- Payload limited to 60,000 characters; output limited to 3,500 tokens.
- No market odds are included in the collector snapshot or intended model input.
- The model is instructed to preserve unknowns and not invent roster, injury, or statistical information.
- CORS is not authentication. Monitor usage in Groq Console and keep the Worker URL private where practical.
- Submitted basketball data is sent to Groq for inference. Do not submit secrets or sensitive personal data.
