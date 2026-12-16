const ALLOWED_ORIGINS = new Set([
  "https://wu2021-wang.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(value, status, origin = "") {
  const headers = {"Content-Type":"application/json; charset=utf-8"};
  if (origin) Object.assign(headers, cors(origin));
  return new Response(JSON.stringify(value), {status, headers});
}
function safeText(value, max = 600) {
  return String(value ?? "").replace(/[\\u0000-\\u001f]/g, " ").slice(0, max);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    // Health checks must work from a direct browser visit or an uptime monitor,
    // where browsers do not send an Origin header.
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ok:true, service:"AI SuperSearch Lite recovery gateway", mode:"deterministic"}, 200, ALLOWED_ORIGINS.has(origin) ? origin : "");
    }

    if (!ALLOWED_ORIGINS.has(origin)) return new Response("Forbidden origin", {status:403});
    if (request.method === "OPTIONS") return new Response(null, {status:204, headers:cors(origin)});
    if (request.method !== "POST" || url.pathname !== "/api/repair") {
      return json({error:"Not found"}, 404, origin);
    }

    let body;
    try { body = await request.json(); }
    catch { return json({error:"Invalid JSON"}, 400, origin); }

    const diagnostic = {
      provider: safeText(body.provider, 40),
      endpoint: safeText(body.endpoint, 180),
      status: Number.isInteger(body.status) ? body.status : null,
      message: safeText(body.message, 600),
      attempts: Math.max(1, Math.min(3, Number(body.attempts) || 1)),
      stage: safeText(body.stage, 40)
    };
    if (!diagnostic.provider || !diagnostic.message) {
      return json({error:"Missing diagnostic fields"}, 400, origin);
    }

    // Deterministic recovery only. No secondary AI provider or credentials are used.
    // The browser already performs two attempts; this endpoint can authorize one final retry.
    const retryableStatuses = new Set([408, 425, 429, 500, 502, 503, 504]);
    const transientMessage = /timeout|timed out|network|fetch failed|connection reset|temporar|socket|aborted/i.test(diagnostic.message);
    const retryable = diagnostic.attempts < 3 &&
      (retryableStatuses.has(diagnostic.status) || (diagnostic.status === null && transientMessage));

    return json({
      action: retryable ? "retry_once" : "stop_and_report",
      retryAfterMs: retryable ? (diagnostic.status === 429 || diagnostic.status === 503 ? 900 : 350) : 0,
      classification: retryable ? "transient_failure" : "non_retryable_or_unknown",
      reason: retryable
        ? "检测到可重试的临时网络或服务故障；允许最后一次重试。"
        : "错误不可安全重试或已达到重试上限；保留原始来源错误。",
      mode: "deterministic"
    }, 200, origin);
  }
};
