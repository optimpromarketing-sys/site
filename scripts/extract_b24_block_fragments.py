#!/usr/bin/env python3
"""Extract archived *rendered* block fragments; NEVER label them editable Bitrix sources."""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
from datetime import datetime, timezone
from bs4 import BeautifulSoup

ROOT = pathlib.Path("site-live/rendered-archive")
TARGETS = ROOT / "targets.json"
OUT = ROOT / "block-fragments"
GLOBAL_WRAPPER_IDS = {"b29134", "b32718"}

def sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()

def extract():
    targets = json.loads(TARGETS.read_text(encoding="utf-8"))["pages"]
    snapshot_report = json.loads((ROOT / "result.json").read_text(encoding="utf-8"))
    results = []
    statuses = {"anchor_verified": 0, "position_inferred": 0,
                "anchor_not_found": 0, "page_unavailable": 0,
                "count_mismatch": 0, "rendered_empty": 0}
    OUT.mkdir(parents=True, exist_ok=True)
    for page in targets:
        lid = int(page["landing_id"])
        source = ROOT / "pages" / f"{lid}.html"
        blocks = page["published_blocks_with_missing_html"]
        if not source.is_file():
            for block in blocks:
                results.append({"landing_id": lid, "block_id": int(block["id"]),
                                "status": "page_unavailable"})
                statuses["page_unavailable"] += 1
            continue
        page_html = source.read_text(encoding="utf-8", errors="replace")
        soup = BeautifulSoup(page_html, "html.parser")
        fragments = []
        if page.get("from_additional_pages"):
            # Distinct sitewide header/footer wrappers appeared on archived pages.
            # Mapping is based on order; it is NOT verified by published block IDs.
            els = [el for el in soup.find_all(id=re.compile(r"^b\d+$"))
                   if el.get("id") not in GLOBAL_WRAPPER_IDS]
            # Each individual block wrapper is expected to appear only once.
            unique_ids = [el.get("id") for el in els]
            if len(els) == len(blocks) and len(set(unique_ids)) == len(els):
                fragments = [(block, el, "position_inferred") for block, el in zip(blocks, els)]
            else:
                for block in blocks:
                    results.append({"landing_id": lid, "block_id": int(block["id"]),
                                    "status": "count_mismatch",
                                    "published_wrapper_count": len(els),
                                    "listed_block_count": len(blocks)})
                    statuses["count_mismatch"] += 1
                continue
        else:
            for block in blocks:
                anchor = block.get("anchor")
                el = soup.find(id=anchor) if anchor else None
                if el is None:
                    results.append({"landing_id": lid, "block_id": int(block["id"]),
                                    "expected_anchor": anchor, "status": "anchor_not_found"})
                    statuses["anchor_not_found"] += 1
                else:
                    fragments.append((block, el, "anchor_verified"))
        for block, el, status in fragments:
            block_id = int(block["id"])
            fragment = str(el)
            if len(fragment) < 100 and not el.get_text(strip=True) and not el.find(["img", "script", "style", "svg", "iframe", "video", "canvas", "form"]):
                status = "rendered_empty"
            if len(fragment) < 20:
                results.append({"landing_id": lid, "block_id": block_id,
                                "status": "anchor_not_found", "reason": "empty fragment"})
                statuses["anchor_not_found"] += 1
                continue
            path = OUT / str(lid) / f"block-{block_id}.html"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(fragment + "\n", encoding="utf-8")
            results.append({
                "landing_id": lid, "block_id": block_id, "status": status,
                "block_code": block.get("code"), "public_wrapper_id": el.get("id"),
                "expected_anchor": block.get("anchor"), "path": str(path),
                "sha256": sha256(fragment + "\n"), "bytes": len((fragment + "\n").encode("utf-8")),
                "source_page_path": str(source), "source_page_sha256": sha256(page_html),
            })
            statuses[status] += 1
        print(f"PAGE {lid} {len(fragments)} fragments", flush=True)
    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "basis": "archived published page HTML, not native editable block HTML",
        "source_pages_snapshot_at": snapshot_report.get("generated_at"),
        "original_missing_blocks": sum(len(x["published_blocks_with_missing_html"]) for x in targets),
        "status_counts": statuses,
        "limitations": [
            "anchor_verified means the published DOM wrapper ID matched Bitrix block metadata; it does not prove editable source equality",
            "position_inferred means the number and order of page block wrappers matched; the mapping to Bitrix block IDs is not independently verified",
            "A rendered_empty wrapper may indicate that actual content is injected dynamically or is absent",
            "External scripts, CSS, fonts, and dynamic content might not be embedded",
            "Snapshots reflect the archived time and are not continuously synchronized",
        ],
        "blocks": results,
    }
    (OUT / "index.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("SUMMARY", json.dumps(statuses, ensure_ascii=False), flush=True)

if __name__ == "__main__":
    extract()
