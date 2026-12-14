const MODEL = "qwen/qwen3.8-27b";
const ALLOWED_ORIGINS = new Set([
  "https://wu2021-wang.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);
const MAX_INPUT = 12000;
function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {"Content-Type":"application/json; charset=utf-8", ...corsHeaders(origin)}
  });
}
function instructions(mode, language) {
  const common = "你是 AI SuperSearch Lite 的基础文字助手。用简体中文解释结果。不要编造来源或声称已经联网核实。保留用户原文中的专有名词、数字和事实；不确定时明确说明。";
  if (mode === "translate") {
    const directions = {
      auto: "自动判断输入语言，在中文和英文之间互译。",
      "zh-en": "将中文翻译成自然、准确的英文。",
      "en-zh": "将英文翻译成自然、准确的简体中文。",
      "ja-zh": "将日文翻译成自然、准确的简体中文。",
      "zh-ja": "将中文翻译成自然、准确的日文。",
      custom: "根据用户在文本中指定的目标语言翻译。"
    };
    return common + " 任务：" + (directions[language] || directions.auto) + " 只翻译，不擅自增删事实；必要时可在译文后简短注明歧义。";
  }
  if (mode === "correct") return common + " 任务：检查错别字、语法、标点、语句不通顺和明显表达问题。先给出修订稿，再列出关键修改点。不要改变原意，不确定的专业术语不要擅自替换。";
  if (mode === "factcheck") return common + " 任务：检查文本中的明显常识矛盾、单位/数量/日期逻辑问题。按“明显问题”“需要外部核实”“暂未发现明显问题”分类，逐条说明理由。没有可靠依据时不得判定为事实错误；不要虚构引用。";
  return common + " 任务：回答用户的基础问题。区分确定信息与不确定信息；涉及最新事实时提醒用户需要查阅最新来源。";
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (!ALLOWED_ORIGINS.has(origin)) return new Response("Forbidden origin", {status:403});
    if (request.method === "OPTIONS") {
      return new Response(null, {status:204, headers:corsHeaders(origin)});
    }
    if (request.method === "GET" && new URL(request.url).pathname === "/health") {
      return json({ok:true, service:"AI SuperSearch Lite AI Worker"},200,origin);
    }
    if (request.method !== "POST" || new URL(request.url).pathname !== "/api/ai") {
      return json({error:"Not found"},404,origin);
    }
    if (!env.GROQ_API_KEY) return json({error:"Worker 尚未配置 GROQ_API_KEY Secret"},503,origin);
    let body;
    try { body = await request.json(); } catch { return json({error:"请求不是有效 JSON"},400,origin); }
    const mode = String(body.mode || "");
    const language = String(body.language || "auto");
    const input = typeof body.input === "string" ? body.input.trim() : "";
    if (!["translate","correct","factcheck","answer"].includes(mode)) return json({error:"不支持的任务类型"},400,origin);
    if (!input || input.length > MAX_INPUT) return json({error:"输入不能为空，且不能超过 12,000 字符"},400,origin);
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method:"POST",
        headers:{"Authorization":"Bearer " + env.GROQ_API_KEY,"Content-Type":"application/json"},
        body:JSON.stringify({
          model:MODEL,
          messages:[
            {role:"system",content:instructions(mode,language)},
            {role:"user",content:input}
          ],
          temperature:0.2,
          max_tokens:1800
        }),
        signal:AbortSignal.timeout(45000)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const status = response.status === 429 ? 429 : 502;
        return json({error:response.status === 429 ? "Groq 免费额度或速率限制已达到，请稍后再试。" : "Groq API 请求失败：" + (data.error?.message || response.status)},status,origin);
      }
      const result = data.choices?.[0]?.message?.content;
      if (!result) return json({error:"模型返回为空，请重试。"},502,origin);
      return json({output:result,model:MODEL},200,origin);
    } catch (error) {
      return json({error:error.name === "TimeoutError" ? "模型响应超时，请稍后重试。" : "AI 服务暂时不可用，请检查 Worker 日志。"},502,origin);
    }
  }
};