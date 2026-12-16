const EXPANSIONS = {
  "人工智能": ["artificial intelligence", "AI", "machine learning"],
  "篮球": ["basketball", "NBA"],
  "气候变化": ["climate change", "global warming"],
  "经济": ["economy", "economic outlook"],
  "芯片": ["semiconductor", "chip industry"],
  "搜索": ["search engine", "web search"]
};
const STOP = new Set(["的","了","和","与","是","在","对","有","怎么","如何","什么","研究","最新","分析","the","a","an","of","and","for","to","in"]);
function plan(q) {
  const terms = [];
  for (const [k, vals] of Object.entries(EXPANSIONS)) if (q.includes(k)) terms.push(...vals);
  const latin = q.match(/[A-Za-z][A-Za-z0-9-]{1,}/g) || [];
  const candidates = [q, ...terms, ...latin.filter(x => !STOP.has(x.toLowerCase()))];
  return [...new Map(candidates.map(x => [x.toLowerCase(), x])).values()].slice(0, 8);
}
function norm(u) {
  try {
    const x = new URL(u); x.hash = "";
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$)/i.test(k)) x.searchParams.delete(k);
    x.searchParams.sort(); return x.toString().replace(/\/$/, "");
  } catch { return u || ""; }
}
async function json(url) {
  const r = await fetch(url, { headers: { "Accept": "application/json", "User-Agent": "GSA-1/0.2" } });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}
async function wikipedia(q) {
  const u = new URL("https://en.wikipedia.org/w/api.php");
  for (const [k,v] of Object.entries({action:"query",list:"search",srsearch:q,format:"json",srlimit:"5"})) u.searchParams.set(k,v);
  const d = await json(u.toString());
  return (d.query?.search || []).map(x => ({title:x.title || "",snippet:(x.snippet || "").replace(/<[^>]*>/g,""),url:"https://en.wikipedia.org/wiki/"+encodeURIComponent((x.title||"").replace(/ /g,"_")),source:"Wikipedia",published:null,language:"en"}));
}
async function crossref(q) {
  const u = new URL("https://api.crossref.org/works");
  u.searchParams.set("query.bibliographic",q); u.searchParams.set("rows","5"); u.searchParams.set("select","title,URL,published,container-title,DOI");
  const d = await json(u.toString());
  return (d.message?.items || []).map(x => ({title:x.title?.[0] || "",snippet:x["container-title"]?.[0] || "",url:x.URL || "",source:"Crossref",published:x.published?.["date-parts"]?.[0]?.join("-") || null,language:"unknown"}));
}
async function openalex(q) {
  const u = new URL("https://api.openalex.org/works"); u.searchParams.set("search",q); u.searchParams.set("per-page","5");
  const d = await json(u.toString());
  return (d.results || []).map(x => ({title:x.title || "",snippet:x.publication_year ? String(x.publication_year) : "",url:x.doi || x.id || "",source:"OpenAlex",published:x.publication_year ? String(x.publication_year) : null,language:"unknown"}));
}
async function gdelt(q) {
  const u = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
  for (const [k,v] of Object.entries({query:q,mode:"ArtList",format:"json",maxrecords:"5",sort:"DateDesc"})) u.searchParams.set(k,v);
  const d = await json(u.toString());
  return (d.articles || []).map(x => ({title:x.title || "",snippet:x.domain || "",url:x.url || "",source:"GDELT",published:x.seendate || null,language:x.language || "unknown"}));
}
function score(x) {
  let s=0; try { const h=new URL(x.url).hostname; if (/\.(gov|edu|int)$/.test(h)) s+=3; } catch {}
  if (x.published) s++; if ((x.snippet||"").length>=120) s++;
  if (["Crossref","OpenAlex"].includes(x.source)) s+=2; return s;
}
async function search(q) {
  const queries=plan(q), providers=[["Wikipedia",wikipedia],["Crossref",crossref],["OpenAlex",openalex],["GDELT",gdelt]];
  const settled=await Promise.all(providers.map(async ([name,fn])=>{
    let rows=[], errors=[];
    for (const term of queries.slice(0,3)) {
      try { rows.push(...await fn(term)); } catch(e) { errors.push(String(e).slice(0,120)); }
    }
    return {name,rows,status:{provider:name,ok:rows.length>0,count:rows.length,error:rows.length?null:(errors.join("; ")||"No results")}};
  }));
  const all=settled.flatMap(x=>x.rows), seenUrl=new Set(),seenTitle=new Set(),results=[];
  for (const x of all) {
    const url=norm(x.url), title=(x.title||"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
    if ((url && seenUrl.has(url)) || (title && seenTitle.has(title))) continue;
    if(url)seenUrl.add(url); if(title)seenTitle.add(title);
    x.normalized_url=url; x.quality_signal=score(x); x.verification="待核验"; x.translation_note="未配置翻译服务，保留原文"; x.title_zh=x.title;
    results.push(x);
  }
  results.sort((a,b)=>b.quality_signal-a.quality_signal || Number(!!b.published)-Number(!!a.published));
  const status=settled.map(x=>x.status);
  return {agent:"GSA-1",query:q,expanded_queries:queries,provider_status:status,
    counts:{collected:status.reduce((n,x)=>n+x.count,0),unique:results.length,providers_ok:status.filter(x=>x.ok).length},
    summary:["本报告由规则驱动程序自动采集和整理，不使用生成式 AI 模型。","搜索摘要不等于已读取并核验网页全文。","质量分仅表示来源元数据线索，不代表事实真实性。","所有条目默认标记为待核验；多个转载来源不视为独立证据。"],results};
}
export async function onRequestGet({request}) {
  const url=new URL(request.url), q=(url.searchParams.get("q")||"").trim();
  if (!q) return Response.json({error:"请先输入搜索主题"},{status:400});
  if (q.length>300) return Response.json({error:"搜索内容不能超过300个字符"},{status:400});
  try {
    const data=await search(q);
    return Response.json(data,{headers:{"Cache-Control":"no-store"}});
  } catch(e) { return Response.json({error:"搜索接口暂时不可用："+String(e).slice(0,180)},{status:502}); }
}
