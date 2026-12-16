from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs
import json, os
from pathlib import Path
from agent import plan_queries, build_report
from providers import search_all, translate_text

ROOT=Path(__file__).parent
HTML=(ROOT/"index.html").read_text(encoding="utf-8")

class Handler(BaseHTTPRequestHandler):
    def send(self, code, body, content_type="application/json; charset=utf-8"):
        raw=body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type",content_type)
        self.send_header("Content-Length",str(len(raw)))
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        parsed=urlparse(self.path)
        if parsed.path=="/":
            return self.send(200,HTML,"text/html; charset=utf-8")
        if parsed.path=="/health":
            return self.send(200,json.dumps({"ok":True,"agent":"GSA-1"}))
        if parsed.path!="/api/search":
            return self.send(404,json.dumps({"error":"Not found"}))
        query=parse_qs(parsed.query).get("q",[""])[0].strip()
        if not query:
            return self.send(400,json.dumps({"error":"请输入搜索主题"},ensure_ascii=False))
        if len(query)>300:
            return self.send(400,json.dumps({"error":"搜索内容最多 300 个字符"},ensure_ascii=False))
        queries=plan_queries(query)
        items,status=search_all(queries)
        report=build_report(query,status,items)
        for item in report["results"]:
            item["title_zh"]=translate_text(item.get("title",""),item.get("language","auto"))["text"]
            item["translation_note"]="原文标题；如未配置翻译服务不会伪装成中文译文"
        return self.send(200,json.dumps(report,ensure_ascii=False))

    def log_message(self, fmt, *args):
        print("%s - %s"%(self.address_string(),fmt%args))

if __name__=="__main__":
    port=int(os.getenv("PORT","8080"))
    print(f"GSA-1 listening on 0.0.0.0:{port}")
    ThreadingHTTPServer(("0.0.0.0",port),Handler).serve_forever()
