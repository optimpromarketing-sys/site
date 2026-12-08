#!/usr/bin/env python3
"""Archive published b24.pro-owned static files, without changing the live site."""
from __future__ import annotations

import hashlib
import json
import os
import pathlib
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from urllib.parse import urlsplit

ROOT = pathlib.Path("site-live/external-assets")
DEST = ROOT / "downloaded"
INDEX = ROOT / "download-result.json"
ALLOWED_PREFIXES = {
    "b24sites.storage.yandexcloud.net": "/b24.pro/",
    "cdn-ru.bitrix24.ru": "/b1445091/",
    "cases.b24.pro": "/wp-content/uploads/",
}
EXTENSIONS = {".js", ".css", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".avif"}
MAX_FILE_BYTES = 12 * 1024 * 1024
MAX_TOTAL_BYTES = 175 * 1024 * 1024

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            raise ValueError("redirect leaves b24.pro-owned storage")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

OPENER = urllib.request.build_opener(SafeRedirect())

def digest(data):
    return hashlib.sha256(data).hexdigest()

def allowed(url):
    p = urlsplit(url)
    suffix = pathlib.PurePosixPath(p.path).suffix.lower()
    return (p.scheme == "https" and p.hostname in ALLOWED_PREFIXES
            and p.path.startswith(ALLOWED_PREFIXES[p.hostname]) and p.username is None
            and p.password is None and p.port is None and suffix in EXTENSIONS)

def gather():
    urls = {}
    for source in sorted(ROOT.glob("inventory-*.json")):
        data = json.loads(source.read_text(encoding="utf-8"))
        for block in data.get("blocks", []):
            for category, values in block.get("urls", {}).items():
                for url in values:
                    if allowed(url):
                        rec = urls.setdefault(url, {"categories": set(), "pages": set()})
                        rec["categories"].add(category)
                        rec["pages"].add(block["lid"])
    return urls

def main():
    DEST.mkdir(parents=True, exist_ok=True)
    records = []
    total = 0
    urls = gather()
    for pos, (url, meta) in enumerate(sorted(urls.items()), start=1):
        p = urlsplit(url)
        ext = pathlib.PurePosixPath(p.path).suffix.lower()
        identifier = hashlib.sha256(url.encode("utf-8")).hexdigest()[:20]
        name = identifier + ext
        path = DEST / name
        entry = {"url": url, "path": str(path), "categories": sorted(meta["categories"]),
                 "landing_ids": sorted(meta["pages"]), "status": "failed"}
        if path.is_file() and 0 < path.stat().st_size <= MAX_FILE_BYTES:
            body = path.read_bytes()
            entry.update(status="saved", sha256=digest(body), bytes=len(body), source="previously_downloaded")
            total += len(body)
        else:
            for attempt in range(3):
                try:
                    req = urllib.request.Request(url, headers={
                        "User-Agent": "OptimPro-site-backup/1.0", "Accept": "*/*"})
                    with OPENER.open(req, timeout=30) as resp:
                        if not allowed(resp.url):
                            raise ValueError("unexpected origin")
                        content_type = resp.headers.get("Content-Type", "").split(";")[0].strip().lower()
                        body = resp.read(MAX_FILE_BYTES + 1)
                    if not body or len(body) > MAX_FILE_BYTES:
                        raise ValueError("empty or oversized asset")
                    if total + len(body) > MAX_TOTAL_BYTES:
                        raise ValueError("total archive limit reached")
                    if body[:256].lower().lstrip().startswith((b"<!doctype html", b"<html")) and ext not in {".svg"}:
                        raise ValueError("received HTML instead of expected asset")
                    temp = path.with_suffix(path.suffix + ".tmp")
                    temp.write_bytes(body)
                    os.replace(temp, path)
                    total += len(body)
                    entry.update(status="saved", sha256=digest(body), bytes=len(body),
                                 content_type=content_type, source="downloaded")
                    break
                except (OSError, ValueError, urllib.error.URLError) as exc:
                    entry["error"] = str(exc)[:240]
                    if attempt < 2:
                        time.sleep(attempt + 1)
        records.append(entry)
        print(f"{pos}/{len(urls)} {entry['status']} {name}", flush=True)

    result = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "scope": "b24.pro-owned object storage, site-portal Bitrix24 CDN uploads, and cases.b24.pro uploads",
        "source": "site-live/external-assets/inventory-*.json",
        "disclaimer": "Only file bytes and hashes are backed up; no URLs in site HTML are rewritten.",
        "target_urls": len(urls),
        "saved": sum(x["status"] == "saved" for x in records),
        "failed": sum(x["status"] != "saved" for x in records),
        "saved_bytes": total,
        "files": records,
    }
    INDEX.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("SUMMARY", json.dumps({k: result[k] for k in ("target_urls", "saved", "failed", "saved_bytes")}), flush=True)

if __name__ == "__main__":
    main()
