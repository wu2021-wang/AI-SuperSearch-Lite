(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const queryInput = $("#query");
  const searchButton = $("#searchButton");
  const statusLine = $("#status");
  const resultsNode = $("#results");
  const savedNode = $("#savedResults");
  const resultCount = $("#resultCount");
  const savedCount = $("#savedCount");
  const STORAGE_KEY = "ai-supersearch-lite.saved.v1";
  let currentResults = [];
  let savedResults = loadSaved();

  function loadSaved() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }
  function persistSaved() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedResults)); }
    catch { statusLine.textContent = "本地存储空间不足，未能保存。请先导出 CSV。"; }
    renderSaved();
  }
  function safeText(value) { return String(value ?? ""); }
  function escapeHtml(value) {
    return safeText(value).replace(/[&<>"']/g, (char) => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[char]);
  }
  function normalize(item) {
    return {
      id: item.id || item.url,
      title: safeText(item.title),
      snippet: safeText(item.snippet),
      url: safeText(item.url),
      source: safeText(item.source),
      collectedAt: new Date().toISOString()
    };
  }
  async function requestJson(url, source) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, {
        headers: {"Accept":"application/json"},
        signal: controller.signal
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } catch (error) {
      if (error.name === "AbortError") throw new Error("请求超时（15秒）");
      throw new Error(error.message || "网络请求失败");
    } finally {
      clearTimeout(timeoutId);
    }
  }
  async function searchWikipedia(query) {
    const url = new URL("https://zh.wikipedia.org/w/api.php");
    url.search = new URLSearchParams({
      action:"query", list:"search", srsearch:query, srlimit:"10",
      format:"json", origin:"*"
    });
    const data = await requestJson(url, "Wikipedia");
    return (data.query?.search || []).map((item) => normalize({
      id:"wiki:" + item.pageid,
      title:item.title,
      snippet:item.snippet.replace(/<[^>]*>/g, ""),
      url:"https://zh.wikipedia.org/?curid=" + item.pageid,
      source:"Wikipedia"
    }));
  }
  async function searchCrossref(query) {
    const url = new URL("https://api.crossref.org/works");
    url.search = new URLSearchParams({query, rows:"10", select:"DOI,title,author,published,URL,type"});
    const data = await requestJson(url, "Crossref");
    return (data.message?.items || []).filter((item) => item.DOI || item.URL).map((item) => {
      const title = Array.isArray(item.title) ? item.title[0] : "";
      const authors = (item.author || []).slice(0,3).map((a) => [a.given,a.family].filter(Boolean).join(" ")).join(", ");
      const year = item.published?.["date-parts"]?.[0]?.[0] || "";
      return normalize({
        id:"doi:" + (item.DOI || item.URL),
        title,
        snippet:[authors, year, item.type].filter(Boolean).join(" · "),
        url:item.URL || (item.DOI ? "https://doi.org/" + item.DOI : ""),
        source:"Crossref"
      });
    }).filter((item) => item.title && item.url);
  }
  function renderResults(items) {
    resultCount.textContent = String(items.length);
    if (!items.length) {
      resultsNode.innerHTML = '<div class="empty">没有返回结果。可换关键词，或检查所选数据源是否可用。</div>';
      return;
    }
    resultsNode.innerHTML = items.map((item, index) => {
      const saved = savedResults.some((entry) => entry.id === item.id);
      return '<article class="result" data-index="' + index + '">' +
        '<div class="result-meta"><span class="source">' + escapeHtml(item.source) + '</span><time>' + escapeHtml(new Date(item.collectedAt).toLocaleString()) + '</time></div>' +
        '<h3><a href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.title) + '</a></h3>' +
        '<p>' + escapeHtml(item.snippet) + '</p><div class="result-foot"><a class="url" href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.url) + '</a>' +
        '<button class="save-one secondary" type="button" data-index="' + index + '"' + (saved ? ' disabled' : '') + '>' + (saved ? '已保存' : '保存') + '</button></div></article>';
    }).join("");
  }
  function renderSaved() {
    savedCount.textContent = String(savedResults.length);
    $("#exportSavedButton").disabled = !savedResults.length;
    $("#clearSavedButton").disabled = !savedResults.length;
    if (!savedResults.length) {
      savedNode.innerHTML = '<div class="empty">保存的结果仅存放在当前浏览器设备。</div>';
      return;
    }
    savedNode.innerHTML = savedResults.map((item) =>
      '<article class="saved-item"><div><strong>' + escapeHtml(item.title) + '</strong><small>' + escapeHtml(item.source) + ' · ' + escapeHtml(item.collectedAt) + '</small></div><button class="remove-one secondary" type="button" data-id="' + escapeHtml(item.id) + '">移除</button></article>'
    ).join("");
  }
  function saveItems(items) {
    const ids = new Set(savedResults.map((item) => item.id));
    const additions = items.filter((item) => !ids.has(item.id));
    savedResults = [...additions, ...savedResults];
    persistSaved();
    renderResults(currentResults);
    statusLine.textContent = "已保存 " + additions.length + " 条新记录到当前设备。";
  }
  function csvCell(value) { return '"' + safeText(value).replace(/"/g, '""') + '"'; }
  function exportCsv(items, filename) {
    if (!items.length) return;
    const columns = ["title","snippet","source","url","collectedAt"];
    const rows = [columns.join(","), ...items.map((item) => columns.map((key) => csvCell(item[key])).join(","))];
    const blob = new Blob(["\uFEFF" + rows.join("\r\n")], {type:"text/csv;charset=utf-8"});
    const link = document.createElement("a");
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl; link.download = filename; link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
  async function runSearch() {
    const query = queryInput.value.trim();
    const providers = [];
    if ($("#wikiSource").checked) providers.push(["Wikipedia", searchWikipedia]);
    if ($("#crossrefSource").checked) providers.push(["Crossref", searchCrossref]);
    if (!query) { statusLine.textContent = "请先输入搜索关键词。"; queryInput.focus(); return; }
    if (!providers.length) { statusLine.textContent = "请至少选择一个搜索来源。"; return; }
    searchButton.disabled = true;
    searchButton.textContent = "搜索中…";
    statusLine.textContent = "正在并行查询 " + providers.map((p) => p[0]).join("、") + "。";
    resultsNode.innerHTML = '<div class="empty">正在请求公开数据源…</div>';
    const settled = await Promise.allSettled(providers.map(([,fn]) => fn(query)));
    currentResults = [];
    const errors = [];
    settled.forEach((result, index) => {
      if (result.status === "fulfilled") currentResults.push(...result.value);
      else errors.push(providers[index][0] + "：" + result.reason.message);
    });
    const seen = new Set();
    currentResults = currentResults.filter((item) => {
      const key = item.id || item.url;
      if (seen.has(key)) return false;
      seen.add(key); return true;
    });
    renderResults(currentResults);
    $("#saveAllButton").disabled = !currentResults.length;
    $("#exportButton").disabled = !currentResults.length;
    statusLine.textContent = "完成：返回 " + currentResults.length + " 条。" +
      (errors.length ? " 部分来源失败：" + errors.join("；") : " 所选来源均已响应。");
    searchButton.disabled = false;
    searchButton.textContent = "搜索";
  }
  searchButton.addEventListener("click", runSearch);
  queryInput.addEventListener("keydown", (event) => { if (event.key === "Enter") runSearch(); });
  resultsNode.addEventListener("click", (event) => {
    const button = event.target.closest(".save-one");
    if (!button) return;
    const item = currentResults[Number(button.dataset.index)];
    if (item) saveItems([item]);
  });
  savedNode.addEventListener("click", (event) => {
    const button = event.target.closest(".remove-one");
    if (!button) return;
    savedResults = savedResults.filter((item) => item.id !== button.dataset.id);
    persistSaved();
  });
  $("#saveAllButton").addEventListener("click", () => saveItems(currentResults));
  $("#exportButton").addEventListener("click", () => exportCsv(currentResults, "supersearch-results.csv"));
  $("#exportSavedButton").addEventListener("click", () => exportCsv(savedResults, "supersearch-saved.csv"));
  $("#clearSavedButton").addEventListener("click", () => {
    if (!window.confirm("确定清空本设备保存的全部记录吗？建议先导出。")) return;
    savedResults = []; persistSaved();
  });
  renderSaved();
})();