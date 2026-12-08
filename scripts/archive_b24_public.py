#!/usr/bin/env python3
"""Archive published site HTML only. Do not modify b24.pro or original source files."""
import json
import pathlib
import time
import urllib.request
from urllib.parse import urlparse, urlsplit, urlunsplit, quote
from html.parser import HTMLParser
from datetime import datetime, timezone

ROOT=pathlib.Path("site-live/rendered-archive")
TARGETS=json.loads((ROOT/"targets.json").read_text(encoding="utf-8"))["pages"]
OUT=ROOT/"pages"
OUT.mkdir(parents=True,exist_ok=True)
class Ids(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.ids=set()
    def handle_starttag(self,tag,attrs):
        value=dict(attrs).get("id")
        if value:self.ids.add(value)
results=[]
previous={}
if (ROOT/"result.json").exists():
    try:
        for old in json.loads((ROOT/"result.json").read_text(encoding="utf-8")).get("results",[]):
            previous[old["landing_id"]]=old
    except (ValueError, KeyError):
        pass
for index,p in enumerate(TARGETS,1):
    original_url=p["url"]
    u=urlsplit(original_url)
    url=urlunsplit((u.scheme,u.netloc,quote(u.path,safe="/%"),u.query,u.fragment))
    cached=previous.get(p["landing_id"])
    if cached and cached.get("status")=="saved_rendered_html" and (ROOT/cached.get("path","").replace("site-live/rendered-archive/","")).is_file():
        results.append(cached)
        print(f"{index}/{len(TARGETS)} {p['landing_id']} cached",flush=True)
        continue
    rec={"landing_id":p["landing_id"],"title":p["title"],"url":original_url,"requested_url":url,"missing_html_block_ids":[b["id"] for b in p["published_blocks_with_missing_html"]]}
    if urlparse(url).hostname!="b24.pro" or not url.startswith("https://"):
        rec["status"]="invalid_url";results.append(rec);continue
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"OptimPro-public-site-archive/1.0","Accept":"text/html,application/xhtml+xml"})
            with urllib.request.urlopen(req,timeout=30) as resp:
                content=resp.read(12000000)
                ct=resp.headers.get("Content-Type","")
                status=resp.status
                resolved=resp.url
            if status!=200 or "html" not in ct.lower() or urlparse(resolved).hostname!="b24.pro":
                raise ValueError(f"status={status} content-type={ct} redirect={resolved}")
            if len(content)<100 or b"<html" not in content.lower():
                raise ValueError("not a complete HTML document")
            parser=Ids()
            parser.feed(content.decode("utf-8",errors="replace"))
            matched=[b for b in p["published_blocks_with_missing_html"] if b.get("anchor") and b["anchor"] in parser.ids]
            rel=f"pages/{p['landing_id']}.html"
            (ROOT/rel).write_bytes(content)
            rec.update(status="saved_rendered_html",path="site-live/rendered-archive/"+rel,bytes=len(content),block_anchors_matched=[b["id"] for b in matched],block_anchors_unchecked=[b["id"] for b in p["published_blocks_with_missing_html"] if not b.get("anchor")],block_anchors_not_found=[b["id"] for b in p["published_blocks_with_missing_html"] if b.get("anchor") and b["anchor"] not in parser.ids])
            break
        except Exception as exc:
            rec.update(status="failed",error=str(exc)[:300])
            if attempt<2:time.sleep(1+attempt)
    results.append(rec)
    print(f"{index}/{len(TARGETS)} {p['landing_id']} {rec['status']}",flush=True)
summary={"generated_at":datetime.now(timezone.utc).isoformat(),"source":"public HTML response from b24.pro; no authenticated editor source","pages_targeted":len(TARGETS),"blocks_targeted":sum(len(p["published_blocks_with_missing_html"]) for p in TARGETS),"pages_saved":sum(r["status"]=="saved_rendered_html" for r in results),"pages_failed":sum(r["status"]!="saved_rendered_html" for r in results),"matched_anchor_count":sum(len(r.get("block_anchors_matched",[])) for r in results),"missing_anchor_count":sum(len(r.get("block_anchors_not_found",[])) for r in results),"notes":["These are full published pages, including shared header and footer, not editor block source.","Block anchors being found verifies presence but not content equivalence or block-level export.","Do not assume published HTML equals editable source."],"results":results}
(ROOT/"result.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("SUMMARY",json.dumps({k:summary[k] for k in ("pages_targeted","blocks_targeted","pages_saved","pages_failed","matched_anchor_count","missing_anchor_count")}),flush=True)
