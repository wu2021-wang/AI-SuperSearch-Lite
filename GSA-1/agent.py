"""GSA-1 deterministic agent core. No LLM or model API is used."""
from __future__ import annotations
import hashlib
import re
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

EXPANSIONS = {
    "人工智能": ["artificial intelligence", "AI", "machine learning", "人工智能"],
    "篮球": ["basketball", "NBA", "篮球"],
    "气候变化": ["climate change", "global warming", "气候变化"],
    "经济": ["economy", "economic outlook", "经济"],
    "芯片": ["semiconductor", "chip industry", "芯片"],
    "搜索": ["search engine", "web search", "搜索引擎"],
}
STOP = {"的", "了", "和", "与", "是", "在", "对", "有", "怎么", "如何", "什么", "研究", "最新", "分析", "the", "a", "an", "of", "and", "for", "to", "in"}

def plan_queries(query: str) -> list[str]:
    q = re.sub(r"\s+", " ", query).strip()
    if not q:
        return []
    terms = [v for k, vals in EXPANSIONS.items() if k in q for v in vals]
    latin = re.findall(r"[A-Za-z][A-Za-z0-9-]{1,}", q)
    useful = [x for x in latin if x.lower() not in STOP]
    candidates = [q] + terms + useful
    out, seen = [], set()
    for item in candidates:
        key = item.casefold()
        if key not in seen:
            seen.add(key)
            out.append(item)
    return out[:8]

def normalize_url(url: str) -> str:
    try:
        p = urlsplit(url.strip())
        host = (p.hostname or "").lower()
        if not host:
            return url.strip()
        path = re.sub(r"/+", "/", p.path or "/")
        if path != "/":
            path = path.rstrip("/")
        ignored = {"utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"}
        query = urlencode(sorted((k, v) for k, v in parse_qsl(p.query, keep_blank_values=True) if k.lower() not in ignored))
        return urlunsplit((p.scheme.lower() or "https", host, path, query, ""))
    except Exception:
        return url.strip()

def fingerprint(item: dict) -> str:
    raw = (item.get("title", "") + " " + item.get("snippet", "")).lower()
    raw = re.sub(r"[^\w\u4e00-\u9fff]+", " ", raw)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:20]

def deduplicate(items: list[dict]) -> list[dict]:
    kept, urls, titles = [], set(), set()
    for item in items:
        url = normalize_url(item.get("url", ""))
        title = re.sub(r"\W+", "", item.get("title", "").casefold())
        if url and url in urls:
            continue
        if title and title in titles:
            continue
        if url:
            urls.add(url)
        if title:
            titles.add(title)
        item["normalized_url"] = url
        item["fingerprint"] = fingerprint(item)
        kept.append(item)
    return kept

def score_source(item: dict) -> int:
    score = 0
    domain = urlsplit(item.get("url", "")).hostname or ""
    if domain.endswith((".gov", ".edu", ".int")):
        score += 3
    if item.get("published"):
        score += 1
    if item.get("snippet") and len(item["snippet"]) >= 120:
        score += 1
    if item.get("source") in {"Crossref", "OpenAlex"}:
        score += 2
    return score

def build_report(query: str, provider_status: list[dict], items: list[dict]) -> dict:
    items = deduplicate(items)
    for item in items:
        item["quality_signal"] = score_source(item)
        item["verification"] = "待核验"
    items.sort(key=lambda x: (x["quality_signal"], bool(x.get("published"))), reverse=True)
    return {
        "agent": "GSA-1",
        "query": query,
        "expanded_queries": plan_queries(query),
        "provider_status": provider_status,
        "counts": {"collected": sum(x.get("count", 0) for x in provider_status),
                   "unique": len(items),
                   "providers_ok": sum(1 for x in provider_status if x.get("ok"))},
        "summary": [
            "本报告由规则驱动程序自动采集和整理，不使用生成式 AI 模型。",
            "搜索摘要不等于已读取并核验网页全文。",
            "质量分仅表示来源元数据线索，不代表事实真实性。",
            "所有条目默认标记为待核验；多个转载来源不视为独立证据。"
        ],
        "results": items
    }
