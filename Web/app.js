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

  // NBA collector: ESPN's public Site API. All schedule-window calculations use Asia/Shanghai.
  const NBA_API = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba";
  const nbaState = { games: [], injuries: [], audit: [], completeness: [], teams: [], refreshedAt: null };
  const UNKNOWN = "待核验";
  const beijingDate = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type)?.value;
    return get("year") + get("month") + get("day");
  };
  const shiftDate = (yyyymmdd, offset) => {
    const d = new Date(Date.UTC(Number(yyyymmdd.slice(0,4)), Number(yyyymmdd.slice(4,6))-1, Number(yyyymmdd.slice(6,8))+offset));
    return d.toISOString().slice(0,10).replace(/-/g,"");
  };
  const nextDate = (yyyymmdd) => shiftDate(yyyymmdd, 1);
  const nbaUrl = (path) => NBA_API + path;
  async function nbaJson(url) {
    return requestJson(url, "ESPN NBA");
  }
  function gameParts(event) {
    const competition = event?.competitions?.[0] || event?.competition || null;
    const competitors = competition?.competitors || event?.competitors || [];
    if (competitors.length < 2) return null;
    const status = competition?.status?.type || competition?.status || event?.status?.type || event?.status || {};
    return { competition: competition || event, competitors, status };
  }
  function isCompletedGame(event) {
    const status = gameParts(event)?.status || {};
    return status.completed === true || status.state === "post" ||
      status.name === "STATUS_FINAL" || status.type === "STATUS_FINAL";
  }
  function eventList(payload) {
    if (Array.isArray(payload?.events)) return payload.events;
    if (Array.isArray(payload?.content?.events)) return payload.content.events;
    if (Array.isArray(payload?.schedule?.events)) return payload.schedule.events;
    return [];
  }
  function normalizedTeamKey(value) {
    return String(value || "").normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]/g, "");
  }
  function scoreValue(score) {
    if (score && typeof score === "object") return score.displayValue ?? score.value ?? UNKNOWN;
    return score ?? UNKNOWN;
  }
  async function refreshNbaSchedule() {
    const button = $("#refreshNbaSchedule");
    const status = $("#nbaScheduleStatus");
    button.disabled = true;
    status.textContent = "正在读取 ESPN 赛程，并按北京时间筛选未来24小时…";
    try {
      const today = beijingDate();
      const yesterday = shiftDate(today, -1);
      const tomorrow = nextDate(today);
      // Beijing is ahead of US game dates; include the prior US calendar date to avoid missing
      // late-night local tip-offs that still fall inside the next 24 hours in China.
      const urls = [yesterday, today, tomorrow].map((date) => nbaUrl("/scoreboard?dates=" + date));
      const responses = await Promise.all(urls.map(nbaJson));
      const events = responses.flatMap((data) => data.events || []);
      const now = Date.now();
      const end = now + 24 * 60 * 60 * 1000;
      const eligible = events.filter((event) => {
        const timestamp = Date.parse(event.date);
        return Number.isFinite(timestamp) && timestamp >= now && timestamp <= end && gameParts(event);
      });
      const teams = new Map();
      for (const event of eligible) {
        const parts = gameParts(event);
        for (const competitor of parts.competitors) {
          const team = competitor.team || {};
          if (team.abbreviation) teams.set(team.abbreviation, {
            abbreviation: team.abbreviation,
            name: team.displayName || team.name || team.abbreviation,
            id: team.id || "",
            games: []
          });
          const entry = teams.get(team.abbreviation);
          if (entry) entry.games.push({ date: event.date, opponent: parts.competitors.find((x) => x !== competitor)?.team?.displayName || UNKNOWN });
        }
      }
      nbaState.teams = [...teams.values()].sort((a,b) => a.name.localeCompare(b.name, "zh-CN"));
      nbaState.refreshedAt = new Date().toISOString();
      const select = $("#nbaTeams");
      select.innerHTML = nbaState.teams.length
        ? nbaState.teams.map((team) => '<option value="' + escapeHtml(team.abbreviation) + '">' +
            escapeHtml(team.name + " (" + team.abbreviation + ")") + '</option>').join("")
        : '<option value="" disabled>未来24小时暂无已确认赛程</option>';
      status.textContent = "赛程刷新成功：" + nbaState.teams.length + " 支球队，" + eligible.length +
        " 场比赛。时间窗口：" + today + "（北京时间）起24小时。";
      addAudit("ESPN 赛程", urls.join(" | "), "未来24小时赛程筛选", "成功", nbaState.refreshedAt);
    } catch (error) {
      status.textContent = "赛程获取失败：" + error.message + "。未使用旧赛程冒充实时数据。";
      addAudit("ESPN 赛程", nbaUrl("/scoreboard"), "未来24小时赛程筛选", "失败：" + error.message, new Date().toISOString());
    } finally {
      button.disabled = false;
    }
  }
  function addAudit(source, url, field, verification, collectedAt = new Date().toISOString(), sourceUpdatedAt = UNKNOWN) {
    nbaState.audit.push({
      source, url, collectedAt, sourceUpdatedAt, field, verification
    });
  }
  async function mapLimit(items, limit, worker) {
    const output = new Array(items.length);
    let cursor = 0;
    const runners = Array.from({length: Math.min(limit, items.length)}, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        try { output[index] = await worker(items[index], index); }
        catch (error) { output[index] = { error }; }
      }
    });
    await Promise.all(runners);
    return output;
  }
  function statLookup(boxTeam) {
    const map = new Map((boxTeam?.statistics || []).map((stat) => [
      String(stat.name || stat.abbreviation || "").toLowerCase(),
      stat.displayValue ?? stat.value ?? UNKNOWN
    ]));
    const find = (...names) => {
      for (const name of names) if (map.has(name.toLowerCase())) return map.get(name.toLowerCase());
      return UNKNOWN;
    };
    return {
      rebounds: find("rebounds", "totalRebounds"),
      assists: find("assists"),
      fieldGoalPct: find("fieldGoalPct", "fieldGoalPercentage", "fg%"),
      threePointPct: find("threePointFieldGoalPct", "threePointPct", "threePointFieldGoalPercentage", "3pt%")
    };
  }
  async function collectTeam(team) {
    const scheduleUrl = nbaUrl("/teams/" + encodeURIComponent(team.id || team.abbreviation) + "/schedule");
    const schedule = await nbaJson(scheduleUrl);
    const allEvents = eventList(schedule);
    const events = allEvents.filter((event) => isCompletedGame(event) &&
      gameParts(event)?.competitors.some((item) =>
        String(item.team?.id || item.id || "") === String(team.id || "") ||
        normalizedTeamKey(item.team?.abbreviation) === normalizedTeamKey(team.abbreviation)
      )).sort((a,b) => Date.parse(b.date) - Date.parse(a.date)).slice(0,15);
    const teamInfo = schedule.team || schedule.teamInfo || {};
    const teamId = String(teamInfo.id || team.id || "");
    if (!events.length) {
      const keys = Object.keys(schedule || {}).join(", ") || "无";
      throw new Error("球队赛程接口未返回可识别的已完成比赛（events=" + allEvents.length +
        "；返回字段=" + keys + "；球队ID=" + (teamId || "缺失") + "）。已记录为数据源异常，不按成功处理。");
    }
    const rows = await mapLimit(events, 4, async (event) => {
      const parts = gameParts(event);
      const own = parts.competitors.find((item) =>
        String(item.team?.id || item.id || "") === teamId
      ) || parts.competitors.find((item) =>
        normalizedTeamKey(item.team?.abbreviation) === normalizedTeamKey(team.abbreviation)
      );
      if (!own) throw new Error("比赛 " + event.id + " 中未找到所选球队 " + team.name);
      const opponent = parts.competitors.find((item) => item !== own);
      const summaryUrl = nbaUrl("/summary?event=" + encodeURIComponent(event.id));
      const summary = await nbaJson(summaryUrl);
      const boxTeams = summary.boxscore?.teams || [];
      const boxTeam = boxTeams.find((item) =>
        String(item.team?.id || "") === teamId ||
        item.team?.abbreviation === team.abbreviation ||
        item.team?.displayName === team.name
      );
      const stats = statLookup(boxTeam);
      const collectedAt = new Date().toISOString();
      const row = {
        team: team.name,
        date: event.date ? new Date(event.date).toLocaleString("zh-CN", {timeZone:"Asia/Shanghai"}) : UNKNOWN,
        opponent: opponent?.team?.displayName || opponent?.team?.abbreviation || UNKNOWN,
        pointsFor: scoreValue(own?.score),
        pointsAgainst: scoreValue(opponent?.score),
        rebounds: stats.rebounds,
        assists: stats.assists,
        fieldGoalPct: stats.fieldGoalPct,
        threePointPct: stats.threePointPct,
        sourceUrl: summaryUrl,
        collectedAt
      };
      for (const field of ["pointsFor","pointsAgainst","rebounds","assists","fieldGoalPct","threePointPct"]) {
        addAudit("ESPN 比赛摘要", summaryUrl, team.name + " / " + field,
          row[field] === UNKNOWN ? "缺失，待核验" : "已从来源提取", collectedAt);
      }
      return row;
    });
    const goodRows = rows.filter((row) => row && !row.error);
    for (const failed of rows.filter((row) => row?.error)) {
      addAudit("ESPN 比赛摘要", scheduleUrl, team.name + " 比赛摘要", "失败：" + failed.error.message);
    }
    const expected = 15 * 6;
    const collected = goodRows.reduce((count,row) =>
      count + ["pointsFor","pointsAgainst","rebounds","assists","fieldGoalPct","threePointPct"]
        .filter((key) => row[key] !== UNKNOWN && row[key] !== null && row[key] !== "").length, 0);
    const note = events.length < 15
      ? "仅找到 " + events.length + " 场已完成比赛；目标为最近15场，缺少的比赛不补造。"
      : "已按比赛日期倒序提取最近15场。";
    return {
      rows: goodRows,
      completeness: {
        team: team.name,
        expectedRecords: expected,
        collectedRecords: collected,
        missingRecords: Math.max(0, expected - collected),
        coverage: (collected / expected * 100).toFixed(1) + "%",
        note
      }
    };
  }
  function walkInjuries(value, output, seen) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach((item) => walkInjuries(item, output, seen)); return; }
    const athlete = value.athlete;
    if (athlete?.displayName || athlete?.fullName) {
      const id = String(value.id || athlete.id || athlete.displayName);
      if (!seen.has(id)) {
        seen.add(id);
        output.push({
          team: value.team?.displayName || value.team?.abbreviation || value.teamName || UNKNOWN,
          player: athlete.displayName || athlete.fullName || UNKNOWN,
          status: value.status || value.type?.name || value.detail || UNKNOWN,
          bodyPart: value.location || value.type?.description || UNKNOWN,
          updatedAt: value.date || value.lastUpdated || UNKNOWN,
          sourceUrl: nbaUrl("/injuries")
        });
      }
    }
    for (const [key, child] of Object.entries(value)) {
      if (key !== "athlete" && child && typeof child === "object") walkInjuries(child, output, seen);
    }
  }
  async function collectNbaInjuries() {
    const url = nbaUrl("/injuries");
    const data = await nbaJson(url);
    const rows = [];
    walkInjuries(data, rows, new Set());
    const selected = new Set(nbaState.teams.filter((team) => nbaState.selectedAbbreviations?.includes(team.abbreviation)).flatMap((team) => [team.name.toLowerCase(), team.abbreviation.toLowerCase()]));
    const filtered = rows.filter((row) => selected.has(String(row.team || "").toLowerCase()));
    const collectedAt = new Date().toISOString();
    addAudit("ESPN NBA 伤病报告", url, "所选球队伤病记录", "联盟接口返回 " + rows.length + " 条；按所选球队匹配后保留 " + filtered.length + " 条", collectedAt);
    return filtered.map((row) => ({...row, collectedAt}));
  }
  function renderNba() {
    const node = $("#nbaResults");
    if (!nbaState.games.length && !nbaState.injuries.length && !nbaState.completeness.length) {
      node.innerHTML = '<div class="empty">尚无采集数据。</div>'; return;
    }
    const games = nbaState.games.map((row) =>
      '<tr><td>' + escapeHtml(row.team) + '</td><td>' + escapeHtml(row.date) + '</td><td>' + escapeHtml(row.opponent) +
      '</td><td>' + escapeHtml(row.pointsFor) + '</td><td>' + escapeHtml(row.pointsAgainst) + '</td><td>' +
      escapeHtml(row.rebounds) + '</td><td>' + escapeHtml(row.assists) + '</td><td>' + escapeHtml(row.fieldGoalPct) +
      '</td><td>' + escapeHtml(row.threePointPct) + '</td></tr>'
    ).join("");
    const injuries = nbaState.injuries.map((row) =>
      '<tr><td>' + escapeHtml(row.team) + '</td><td>' + escapeHtml(row.player) + '</td><td>' +
      escapeHtml(row.status) + '</td><td>' + escapeHtml(row.bodyPart) + '</td><td>' + escapeHtml(row.updatedAt) + '</td></tr>'
    ).join("");
    const completeness = nbaState.completeness.map((row) =>
      '<tr><td>' + escapeHtml(row.team) + '</td><td>' + row.expectedRecords + '</td><td>' +
      row.collectedRecords + '</td><td>' + row.missingRecords + '</td><td>' + row.coverage +
      '</td><td>' + escapeHtml(row.note) + '</td></tr>'
    ).join("");
    node.innerHTML =
      '<h3>最近15场比赛（来源可提供范围内）</h3><div class="table-wrap"><table><thead><tr><th>球队</th><th>比赛日期（北京时间）</th><th>对手</th><th>得分</th><th>失分</th><th>篮板</th><th>助攻</th><th>投篮命中率</th><th>三分命中率</th></tr></thead><tbody>' +
      (games || '<tr><td colspan="9">没有可用比赛记录</td></tr>') + '</tbody></table></div>' +
      '<h3>公开伤病报告</h3><div class="table-wrap"><table><thead><tr><th>球队</th><th>球员</th><th>状态/描述</th><th>部位</th><th>来源更新时间</th></tr></thead><tbody>' +
      (injuries || '<tr><td colspan="5">当前来源未返回可识别的伤病记录；不能据此认定无人伤病。</td></tr>') + '</tbody></table></div>' +
      '<h3>采集完整性</h3><div class="table-wrap"><table><thead><tr><th>球队</th><th>应采字段数</th><th>已采字段数</th><th>缺失字段数</th><th>覆盖率</th><th>说明</th></tr></thead><tbody>' +
      (completeness || '<tr><td colspan="6">暂无完整性统计</td></tr>') + '</tbody></table></div>' +
      '<p class="fine-print">来源审计记录：' + nbaState.audit.length + ' 条。导出工作簿可查看每项数据的来源链接、抓取时间与核验状态。</p>';
  }
  function xmlEscape(value) {
    return safeText(value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
      .replace(/"/g,"&quot;").replace(/'/g,"&apos;");
  }
  function excelWorkbook(sheets) {
    const ns = 'xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"';
    const worksheet = (name, rows) => '<Worksheet ss:Name="' + xmlEscape(name) + '"><Table>' +
      rows.map((row) => '<Row>' + row.map((cell) =>
        '<Cell><Data ss:Type="String">' + xmlEscape(cell) + '</Data></Cell>').join("") + '</Row>').join("") +
      '</Table></Worksheet>';
    return '<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?>' +
      '<Workbook ' + ns + '>' + sheets.map((sheet) => worksheet(sheet.name, sheet.rows)).join("") + '</Workbook>';
  }
  function exportNbaWorkbook() {
    const gameRows = [["球队","比赛日期（北京时间）","对手","得分","失分","篮板","助攻","投篮命中率","三分命中率","来源URL","抓取时间"],
      ...nbaState.games.map((r) => [r.team,r.date,r.opponent,r.pointsFor,r.pointsAgainst,r.rebounds,r.assists,r.fieldGoalPct,r.threePointPct,r.sourceUrl,r.collectedAt])];
    const injuryRows = [["球队","球员","伤病状态/描述","受伤部位","来源更新时间","来源URL","抓取时间"],
      ...nbaState.injuries.map((r) => [r.team,r.player,r.status,r.bodyPart,r.updatedAt,r.sourceUrl,r.collectedAt])];
    const auditRows = [["来源名称","来源URL","采集时间","来源更新时间","字段/记录","核验状态"],
      ...nbaState.audit.map((r) => [r.source,r.url,r.collectedAt,r.sourceUpdatedAt,r.field,r.verification])];
    const coverageRows = [["球队","应采字段数","已采字段数","缺失字段数","覆盖率","说明"],
      ...nbaState.completeness.map((r) => [r.team,r.expectedRecords,r.collectedRecords,r.missingRecords,r.coverage,r.note])];
    const xml = excelWorkbook([
      {name:"球队比赛数据",rows:gameRows},{name:"球队伤病数据",rows:injuryRows},
      {name:"数据来源审计",rows:auditRows},{name:"采集完整性",rows:coverageRows}
    ]);
    const blob = new Blob(["\uFEFF",xml], {type:"application/vnd.ms-excel;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "NBA-数据采集-" + beijingDate() + ".xls"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function runNbaCollection() {
    const selected = [...$("#nbaTeams").selectedOptions].map((option) => option.value).filter(Boolean);
    const custom = $("#customTeam").value.trim();
    const teams = selected.map((abbr) => nbaState.teams.find((team) => team.abbreviation === abbr)).filter(Boolean);
    nbaState.selectedAbbreviations = selected;
    if (custom) teams.push({abbreviation:custom, name:custom + "（手动输入/自定义球队）", id:"", custom:true});
    if (!teams.length) {
      $("#nbaCollectStatus").textContent = "请先刷新赛程并选择球队，或手动输入一支球队。"; return;
    }
    const button = $("#collectNba");
    button.disabled = true;
    $("#nbaCollectStatus").textContent = "正在采集 " + teams.length + " 支球队的近期比赛与伤病数据…";
    nbaState.games = []; nbaState.injuries = []; nbaState.completeness = []; nbaState.audit = [];
    const results = await mapLimit(teams, 2, async (team) => {
      if (team.custom) {
        const url = nbaUrl("/teams/" + encodeURIComponent(team.abbreviation) + "/schedule");
        const matched = nbaState.teams.find((candidate) => {
          const value = team.abbreviation.trim().toLowerCase();
          return candidate.abbreviation.toLowerCase() === value || candidate.name.toLowerCase() === value;
        });
        if (matched) return await collectTeam(matched);
        addAudit("自定义球队匹配", url, team.name, "未匹配：当前免费 ESPN NBA 数据源仅支持已识别的 NBA 球队；非 NBA 球队没有可核验的对应数据源。");
        return {rows:[],completeness:{team:team.name,expectedRecords:90,collectedRecords:0,missingRecords:90,coverage:"0.0%",note:"未匹配到可核验球队身份；未生成虚构比赛数据。"}};
      }
      try { return await collectTeam(team); }
      catch (error) {
        addAudit("ESPN 球队赛程", nbaUrl("/teams/" + encodeURIComponent(team.abbreviation) + "/schedule"),
          team.name, "失败：" + error.message);
        return {rows:[],completeness:{team:team.name,expectedRecords:90,collectedRecords:0,missingRecords:90,coverage:"0.0%",note:"球队数据源请求失败，未视为采集成功：" + error.message}};
      }
    });
    for (const result of results) {
      nbaState.games.push(...(result.rows || []));
      nbaState.completeness.push(result.completeness);
    }
    try { nbaState.injuries = await collectNbaInjuries(); }
    catch (error) { addAudit("ESPN NBA 伤病报告", nbaUrl("/injuries"), "联盟伤病记录", "失败：" + error.message); }
    renderNba();
    $("#exportNbaExcel").disabled = false;
    const failed = nbaState.audit.filter((row) => row.verification.startsWith("失败") || row.verification.startsWith("未匹配"));
    const failedTeams = nbaState.completeness.filter((row) => row.collectedRecords === 0 || row.note.includes("请求失败") || row.note.includes("未匹配"));
    const noGames = nbaState.games.length === 0;
    $("#nbaCollectStatus").textContent = noGames
      ? "采集未通过：比赛记录为 0 条。伤病记录 " + nbaState.injuries.length +
        " 条；失败/未匹配审计 " + failed.length + " 条。请查看完整性与审计表，不能将本次结果视为成功。"
      : "采集结束：比赛记录 " + nbaState.games.length + " 条，伤病记录 " +
        nbaState.injuries.length + " 条；失败/未匹配审计 " + failed.length +
        " 条；无比赛数据的球队 " + failedTeams.length + " 支。请查看完整性与审计表。";
    button.disabled = false;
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
  $("#refreshNbaSchedule").addEventListener("click", refreshNbaSchedule);
  $("#collectNba").addEventListener("click", runNbaCollection);
  $("#exportNbaExcel").addEventListener("click", exportNbaWorkbook);
  renderSaved();
})();