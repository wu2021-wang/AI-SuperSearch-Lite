"""Public search/data provider adapters. Each provider is isolated and may fail independently."""
from __future__ import annotations
import json
import os
import urllib.parse
import urllib.request
from datetime import datetime, timezone

TIMEOUT = 12
UA = "GSA-1/0.1 (personal research assistant; contact: not-provided)"

def get_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as response:
        return json.loads(response.read().decode("utf-8", "replace"))

def wikipedia(q: str):
    url = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({
        "action":"query", "list":"search", "srsearch":q, "format":"json", "srlimit":5
    })
    data = get_json(url)
    return [{
        "title": x.get("title",""), "snippet": x.get("snippet","").replace("<span class=\"searchmatch\">","").replace("</span>",""),
        "url": "https://en.wikipedia.org/wiki/" + urllib.parse.quote(x.get("title","").replace(" ","_")),
        "source":"Wikipedia", "published":None, "language":"en"
    } for x in data.get("query",{}).get("search",[])]

def crossref(q: str):
    url = "https://api.crossref.org/works?" + urllib.parse.urlencode({"query.bibliographic":q,"rows":5,"select":"title,URL,published,author,container-title,DOI"})
    data = get_json(url)
    out=[]
    for x in data.get("message",{}).get("items",[]):
        title=(x.get("title") or [""])[0]
        date=x.get("published",{}).get("date-parts",[[None]])[0]
        published="-".join(str(v) for v in date) if date and date[0] else None
        out.append({"title":title,"snippet":(x.get("container-title") or [""])[0],"url":x.get("URL",""),
                    "source":"Crossref","published":published,"language":"unknown"})
    return out

def openalex(q: str):
    url = "https://api.openalex.org/works?" + urllib.parse.urlencode({"search":q,"per-page":5})
    data=get_json(url)
    out=[]
    for x in data.get("results",[]):
        out.append({"title":x.get("title",""),"snippet":x.get("publication_year") and str(x["publication_year"]) or "",
                    "url":x.get("doi") or x.get("id",""),"source":"OpenAlex",
                    "published":str(x.get("publication_year")) if x.get("publication_year") else None,"language":"unknown"})
    return out

def gdelt(q: str):
    url = "https://api.gdeltproject.org/api/v2/doc/doc?" + urllib.parse.urlencode({
        "query":q,"mode":"ArtList","format":"json","maxrecords":5,"sort":"DateDesc"
    })
    data=get_json(url)
    out=[]
    for x in data.get("articles",[]):
        out.append({"title":x.get("title",""),"snippet":x.get("domain",""),"url":x.get("url",""),
                    "source":"GDELT","published":x.get("seendate"),"language":x.get("language","unknown")})
    return out

PROVIDERS = [("Wikipedia", wikipedia), ("Crossref", crossref), ("OpenAlex", openalex), ("GDELT", gdelt)]

def search_all(queries: list[str]):
    results, statuses = [], []
    # Limit fan-out to protect free-tier resources and public providers.
    for name, fn in PROVIDERS:
        count, errors = 0, []
        for q in queries[:3]:
            try:
                batch=fn(q)
                results.extend(batch)
                count += len(batch)
            except Exception as exc:
                errors.append(type(exc).__name__ + ": " + str(exc)[:180])
        statuses.append({"provider":name,"ok":count>0,"count":count,
                         "error":None if count else ("; ".join(errors[:2]) or "No results")})
    return results, statuses

def translate_text(text: str, source: str = "auto", target: str = "zh"):
    """Optional LibreTranslate-compatible adapter; no model is bundled."""
    endpoint=os.getenv("TRANSLATE_URL","").strip()
    if not endpoint or not text:
        return {"text":text,"translated":False,"note":"未配置翻译服务，保留原文"}
    payload=json.dumps({"q":text[:4000],"source":source,"target":target,"format":"text"}).encode()
    req=urllib.request.Request(endpoint.rstrip("/")+"/translate",data=payload,
        headers={"Content-Type":"application/json","User-Agent":UA})
    try:
        with urllib.request.urlopen(req,timeout=TIMEOUT) as response:
            translated=json.loads(response.read().decode()).get("translatedText")
        if translated:
            return {"text":translated,"translated":True,"note":"外部翻译服务结果"}
    except Exception as exc:
        return {"text":text,"translated":False,"note":"翻译服务失败："+type(exc).__name__}
    return {"text":text,"translated":False,"note":"翻译服务未返回译文"}
