import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../Web/index.html", import.meta.url), "utf8");
const js = await readFile(new URL("../Web/app.js", import.meta.url), "utf8");
const css = await readFile(new URL("../Web/style.css", import.meta.url), "utf8");
const nbaDoc = await readFile(new URL("../Docs/NBA-DATA-TEMPLATE.md", import.meta.url), "utf8");
const repairJs = await readFile(new URL("../Web/ai-repair.js", import.meta.url), "utf8");
const configJs = await readFile(new URL("../Web/config.js", import.meta.url), "utf8");
const workerJs = await readFile(new URL("../AI-Worker/worker.js", import.meta.url), "utf8");

test("Web entry page loads its stylesheet and application script", () => {
  assert.match(html, /href="style\.css"/);
  assert.match(html, /src="app\.js"/);
  assert.ok(css.length > 1000);
  assert.ok(js.length > 1000);
});

test("all UI selectors used by the app exist in the HTML", () => {
  const selectors = [...js.matchAll(/\$\("#([A-Za-z][A-Za-z0-9_-]*)"\)/g)].map((m) => m[1]);
  for (const id of new Set(selectors)) {
    assert.match(html, new RegExp('id="' + id + '"'), "Missing element #" + id);
  }
});

test("search providers, independent failure handling, save and export paths exist", () => {
  assert.match(js, /zh\.wikipedia\.org\/w\/api\.php/);
  assert.match(js, /api\.crossref\.org\/works/);
  assert.match(js, /Promise\.allSettled/);
  assert.match(js, /localStorage/);
  assert.match(js, /text\/csv;charset=utf-8/);
  assert.match(js, /saveItems/);
});

test("NBA collector uses Beijing-time schedule filtering and source-backed ESPN data", () => {
  assert.match(html, /refreshNbaSchedule/);
  assert.match(html, /collectNba/);
  assert.match(html, /exportNbaExcel/);
  assert.match(js, /Asia\/Shanghai/);
  assert.match(js, /site\.api\.espn\.com/);
  assert.match(js, /\/scoreboard\?dates=/);
  assert.match(js, /\/teams\//);
  assert.match(js, /encodeURIComponent\(team\.id \|\| team\.abbreviation\)/, "NBA team schedule must use the ESPN team ID when available");
  assert.match(js, /selectedAbbreviations/, "Injury results must be scoped to the teams selected for collection");
  assert.match(js, /匹配所选球队/, "League-wide injury feed must not be presented as selected-team results");
  assert.match(js, /function isCompletedGame/, "Completed game detection must handle ESPN status variants");
  assert.match(js, /function eventList/, "Schedule parsing must validate supported ESPN event containers");
  assert.match(js, /球队赛程接口未返回可识别的已完成比赛/, "An empty schedule must be audited as a source failure");
  assert.match(js, /const expected = 15 \* GAME_STAT_FIELDS\.length/, "Completeness must measure all required and extended stats across 15 games");
  assert.doesNotMatch(js, /expectedRecords\s*:\s*90|missingRecords\s*:\s*90/, "Failure and custom-team completeness must not retain the legacy 90-field target");
  assert.match(js, /expectedRecords:15 \* GAME_STAT_FIELDS\.length,collectedRecords:0,missingRecords:15 \* GAME_STAT_FIELDS\.length/, "Failed collection paths must use the same 15-game extended-stat target");
  assert.match(js, /采集未通过：比赛记录为 0 条/, "Zero game rows must never be reported as a successful collection");
  assert.match(js, /\/summary\?event=/);
  assert.match(js, /\/injuries/);
  assert.match(js, /待核验/);
  assert.match(js, /function makeXlsx/);
  assert.ok(js.includes("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
  assert.match(js, /\.xlsx["']/);
  assert.doesNotMatch(js, /\.xls["']/);
  assert.match(js, /球队比赛数据/);
  assert.match(js, /球队伤病数据/);
  assert.match(js, /数据来源审计/);
  assert.match(js, /采集完整性/);
  assert.match(nbaDoc, /Asia\/Shanghai|北京时间/);
});

test("NBA injury rows inherit parent team identity and exclude unassigned records", () => {
  assert.match(js, /function walkInjuries\(value, output, seen, inheritedTeam = null/);
  assert.match(js, /const nextTeam = key === "team"/);
  assert.match(js, /selectedIds/);
  assert.match(js, /selectedAbbrs/);
  assert.match(js, /球队身份缺失/);
  assert.match(js, /仅导出匹配记录/);
});

test("manual NBA matchup input splits Chinese team aliases and scopes injuries", () => {
  assert.match(js, /function splitManualTeamInput/);
  assert.match(js, /猛龙/);
  assert.match(js, /黄蜂/);
  assert.match(js, /resolveManualNbaTeam\(token\)/);
  assert.match(js, /nbaState\.selectedAbbreviations = \[\.\.\.selectedAbbreviations\]/);
  assert.match(html, /猛龙VS黄蜂/);
});

test("manual NBA teams remain eligible for injury matching without a schedule refresh", () => {
  assert.match(js, /id:NBA_ESPN_IDS\[abbr\] \|\| ""/);
  assert.match(js, /name:\(NBA_MANUAL_ALIASES\[abbr\] \|\| \[\]\)\.find/);
});

test("manual-team recognition audit is not erased before collection starts", () => {
  const start = js.indexOf("async function runNbaCollection()");
  const end = js.indexOf("searchButton.addEventListener", start);
  const body = js.slice(start, end);
  const status = body.indexOf("正在采集 ");
  assert.ok(status >= 0);
  assert.equal(body.indexOf("nbaState.audit = []", status), -1,
    "Do not clear the audit after manual team recognition has been recorded");
});

test("NBA results expose detailed source audit rows and failure reasons on screen", () => {
  assert.match(js, /数据来源审计（' \+ nbaState\.audit\.length/);
  assert.match(js, /核验状态\/失败原因/);
  assert.match(js, /const audit = nbaState\.audit\.map/);
});

test("NBA recent-game collection includes expanded team boxscore statistics", () => {
  for (const field of ["offensiveRebounds","defensiveRebounds","steals","blocks","turnovers","fouls","freeThrowPct"]) {
    assert.match(js, new RegExp(field), "Missing extended stat: " + field);
  }
  assert.match(js, /GAME_STAT_FIELDS/);
  assert.match(js, /最近15场比赛及扩展统计/);
  assert.match(js, /进攻篮板/);
  assert.match(js, /防守篮板/);
  assert.match(js, /罚球命中率/);
});


test("AI recovery runs in the background without a separate NBA analysis panel", () => {
  assert.doesNotMatch(html, /ai-panel|NBA AI ANALYST|aiWorkerUrl|nba-ai\.js/);
  assert.match(html, /src="config\.js"/);
  assert.match(html, /src="ai-repair\.js"/);
  assert.match(html, /src="app\.js"/);
  assert.match(js, /async function requestJsonOnce/);
  assert.match(js, /window\.aiRepairDiagnose/);
  assert.match(js, /error\.retryable/);
  assert.match(repairJs, /\/api\/repair/);
  assert.match(configJs, /AI_REPAIR_CONFIG/);
  assert.doesNotMatch(configJs + js + repairJs, /gsk_[A-Za-z0-9]{12,}/);
  assert.match(workerJs, /qwen\/qwen3\.8-27b/);
  assert.match(workerJs, /GROQ_API_KEY/);
  assert.match(workerJs, /stop_and_report/);
  assert.match(workerJs, /retry_once/);
});

test("AI repair can only authorize one retry and cannot rewrite source requests", () => {
  assert.match(workerJs, /同一个请求最多只允许额外重试一次/);
  assert.match(workerJs, /decision\.action === "retry_once"/);
  assert.doesNotMatch(workerJs, /repairCode|newUrl|replacementUrl|eval\(/);
});
