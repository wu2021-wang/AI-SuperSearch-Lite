(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const URL_KEY = "ai-supersearch-lite.worker-url.v1";
  const workerInput = $("aiWorkerUrl");
  const modeInput = $("aiMode");
  const languageInput = $("aiLanguage");
  const textInput = $("aiInput");
  const runButton = $("aiRun");
  const status = $("aiStatus");
  const output = $("aiOutput";
  workerInput.value = localStorage.getItem(URL_KEY) || "";
  workerInput.addEventListener("change", () => {
    const value = workerInput.value.trim().replace(/\/$/, "");
    if (value && !/^https:\/\//i.test(value)) {
      status.textContent = "服务地址必须以 https:// 开头。";
      return;
    }
    localStorage.setItem(URL_KEY, value);
    workerInput.value = value;
    status.textContent = value ? "服务地址已保存在本设备。" : "已清除服务地址。";
  });
  modeInput.addEventListener("change", () => {
    $("aiLanguageWrap").hidden = modeInput.value !== "translate";
  });
  $("aiLanguageWrap").hidden = modeInput.value !== "translate";
  runButton.addEventListener("click", async () => {
    const endpoint = workerInput.value.trim().replace(/\/$/, "");
    const input = textInput.value.trim();
    if (!endpoint) { status.textContent = "请先填写 Cloudflare Worker 服务地址。"; workerInput.focus(); return; }
    if (!/^https:\/\//i.test(endpoint)) { status.textContent = "服务地址必须以 https:// 开头。"; return; }
    if (!input) { status.textContent = "请先输入要处理的内容。"; textInput.focus(); return; }
    runButton.disabled = true;
    runButton.textContent = "处理中…";
    status.textContent = "正在调用免费额度模型…";
    output.textContent = "请稍候。";
    try {
      const response = await fetch(endpoint + "/api/ai", {
        method: "POST",
        headers: {"Content-Type":"application/json","Accept":"application/json"},
        body: JSON.stringify({mode:modeInput.value,language:languageInput.value,input})
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || ("HTTP " + response.status));
      output.textContent = data.output || "模型没有返回可显示的内容。";
      status.textContent = "处理完成 · " + (data.model || "Groq AI");
    } catch (error) {
      output.textContent = "本次请求未成功。";
      status.textContent = error.message || "连接失败，请检查 Worker 地址和部署状态。";
    } finally {
      runButton.disabled = false;
      runButton.textContent = "开始处理";
    }
  });
})();