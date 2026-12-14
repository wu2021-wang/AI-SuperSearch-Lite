(() => {
  "use strict";
  // NBA-only analysis client; reads the current collector snapshot and sends no API secret.
  const $ = (id) => document.getElementById(id);
  const URL_KEY = "ai-supersearch-lite.nba-worker-url.v1";
  const workerInput = $("aiWorkerUrl");
  const modeInput = $("aiMode");
  const focusInput = $("aiFocus");
  const questionInput = $("aiQuestion");
  const runButton = $("aiRun");
  const status = $("aiStatus");
  const output = $("aiOutput");
  if (!workerInput || !runButton) return;
  workerInput.value = localStorage.getItem(URL_KEY) || "";
  workerInput.addEventListener("change", () => {
    const value = workerInput.value.trim().replace(/\/$/, "");
    if (value && !/^https:\/\//i.test(value)) {
      status.textContent = "Worker 地址必须以 https:// 开头。";
      return;
    }
    localStorage.setItem(URL_KEY, value);
    workerInput.value = value;
    status.textContent = value ? "服务地址已保存在本设备。" : "已清除服务地址。";
  });
  runButton.addEventListener("click", async () => {
    const endpoint = workerInput.value.trim().replace(/\/$/, "");
    if (!endpoint || !/^https:\/\//i.test(endpoint)) {
      status.textContent = "请先填写正确的 Cloudflare Worker HTTPS 地址。";
      workerInput.focus(); return;
    }
    const snapshot = typeof window.getNbaAiSnapshot === "function" ? window.getNbaAiSnapshot() : null;
    if (!snapshot || !snapshot.games.length) {
      status.textContent = "目前没有已采集的比赛数据。请先在上方刷新赛程并采集球队。";
      return;
    }
    runButton.disabled = true;
    runButton.textContent = "分析中…";
    status.textContent = "正在把已采集的比赛、伤病和审计数据交给模型分析…";
    output.textContent = "请稍候。";
    try {
      const response = await fetch(endpoint + "/api/nba-analysis", {
        method:"POST",
        headers:{"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify({
          task:modeInput.value, focus:focusInput.value,
          question:questionInput.value.trim(), data:snapshot
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || ("HTTP " + response.status));
      output.textContent = result.analysis || "模型没有返回分析内容。";
      status.textContent = "分析完成 · " + (result.model || "Groq") +
        " · 已纳入 " + snapshot.games.length + " 条比赛记录";
    } catch (error) {
      output.textContent = "本次分析没有完成。";
      status.textContent = error.message || "连接失败，请检查 Worker 部署和 API Secret。";
    } finally {
      runButton.disabled = false;
      runButton.textContent = "分析已采集的篮球数据";
    }
  });
})();