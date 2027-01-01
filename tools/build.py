"""把 upstream（原站快照）、data（2027 新增）與 src（版面）合成 dist/。不連網、可重跑、結果固定。"""
import collections, json, pathlib, shutil, html
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://zephyuswarm.github.io/liubai/"
OLD = "https://quiet-reader-liubai.mauvevale11.chatgpt.site/"
def read(p, default=None):
    f = ROOT/p
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() or default is None else default

def source_entry(s):
    return {"id": "src27-"+s["id"], "origin": s["origin"], "provenance": [], "role": "", "editorialStatus": "new_2027",
        "discoveryClass": "", "discoveryExplanation": "", "discoveryVerification": "", "ownSocialProfile": None, "access": "",
        "verificationScope": f"{s['checked_on']} 核對：網站可開啟，所列代表作的標題與頁面相符。介紹為編者撰寫，未逐篇核讀整個網站。",
        "name": s["name"], "group": s["group"], "url": s["url"], "topics": s["topics"].split(" / "), "language": s["language"],
        "why": s["why"], "caveat": s["caveat"], "assessment": "", "optional": False, "cadence": "",
        "articles": [{"title": t, "url": u, "date": None, "date_precision": None} for t, u in s["articles"]],
        "firstEntry": ({"title": s["articles"][0][0], "url": s["articles"][0][1]} if s["articles"] else None),
        "affiliatedSocialPage": None, "unverifiedTaggedProfile": None}

def minutes(p):
    """英文等約 230 詞／分；中日韓約 400 字／分。"""
    m = p["words"]/(400 if p["language"][:2] in ("zh", "ja", "ko") else 230)
    return f"{max(1, round(m*.85))}–{max(2, round(m*1.15))}"

def work_entry(p):
    day = len(p["published"] or "") == 10
    return {"id": p["id"], "distinct_work_id": p["id"], "title": p["title"], "url": p["url"], "authors": p["authors"],
        "authorship_note": None, "source_name": p["source_name"], "source_url": p["source_url"], "language": p["language"],
        "format": "text_article", "format_labels": [], "why_read": p["why_read"], "guide": p["guide"], "question": p["question"],
        "caveat": p["caveat"], "objection": p["objection"], "availability": "2027年1月可免費閱讀；之後的存取條件可能改變。", "reading_scope_note": p["read_scope"],
        "reading_minutes_estimate": minutes(p)+" 分鐘（依字數推估）", "content_notes": p.get("content_notes") or [], "topics": [p["field"]], "topic": p["field"], "tags": [p["topic"]],
        "dates": {"display_date": p["published"], "precision": "day" if day else "partial"} if p["published"] else {},
        "underlying_book": None, "contributors": [{"name": a, "role": "author"} for a in p["authors"]], "duration": {}, "chapter_links": [],
        "admission_status": "qualified", "verification_status": "reviewed_2027", "vetted_scope_note": p["read_scope"], "verification_checked_on": p["reviewed_on"]}

def day_card(date, e):
    mins = e.get("reading_minutes_estimate")
    if isinstance(mins, list): mins = "–".join(map(str, mins))
    new = e["verification_status"] == "reviewed_2027"
    return {"id": "day-"+date, "author": "、".join(e["authors"]) or e["source_name"], "title": e["title"], "url": e["url"],
        "published_date": (e.get("dates") or {}).get("display_date"), "language": e["language"], "topic": " · ".join([e.get("topic") or (e.get("topics") or [""])[0]] + (e.get("tags") or [] if new else [])),
        "reading_minutes_estimate": mins, "why_read": e.get("why_read") or "", "guide": e["guide"], "caveat": e["caveat"], "question": e.get("question"),
        "objection": e.get("objection"), "content_notes": e.get("content_notes") or [], "access": "free", "access_label": "核對時可免費閱讀", "reading_date": date,
        "access_checked_at": e["verification_checked_on"], "sourceId": None, "verification": "full_text_read",
        "verification_scope": e.get("reading_scope_note") or "", "verification_context": "" if new else "由作品收藏排入 2027 日曆，沿用 2026 年 10 月的核讀紀錄。",
        "admission_status": "qualified", "verification_status": e["verification_status"], "vetted_scope_note": e["vetted_scope_note"],
        "verification_checked_on": e["verification_checked_on"], "collection_id": e["id"]}

def build():
    raw = (ROOT/"upstream/data.json").read_text(encoding="utf-8").replace(OLD+"reading/terada-cup", SITE+"reading/terada-cup.html").replace("terada-cup.html.html", "terada-cup.html")
    d = json.loads(raw)
    sources, picks, calendar = read("data/sources.json"), read("data/picks.json", []), read("data/calendar.json", {"start": "2027-01-01", "days": []})
    d["sources"] += [source_entry(s) for s in sources]
    hw = next(s for s in d["sources"] if s["name"] == "Hillel Wayne")
    if not any(a["url"].endswith("/stamping-on-eventstream/") for a in hw["articles"]):
        hw["articles"].append({"title": "原文與更正（zip 存檔補入）", "url": "https://www.hillelwayne.com/post/stamping-on-eventstream/", "date": None, "date_precision": None})
    c = d["collection"]
    c["entries"] = [work_entry(p) for p in picks] + c["entries"]
    c["work_count"] = len(c["entries"]); c["format_counts"] = dict(collections.Counter(e["format"] for e in c["entries"]))
    c["reading_note"] = f"其中 {len(picks)} 件為 2027 年新選，已讀全文並由另一位評審獨立複讀；其餘沿用 2026 年 10 月的核讀紀錄。" + c["reading_note"]
    by = {e["id"]: e for e in c["entries"]}
    d["queue"] += [day_card(x["date"], by[x["work"]]) for x in calendar["days"]]
    d["seasonStart"] = calendar["start"]; d["reviewDate"] = calendar.get("reviewed", d["reviewDate"])
    d["representedSources"] = len({q["author"] for q in d["queue"]}); d["version"] = "liubai-github-2027"
    dist = ROOT/"dist"
    if dist.exists(): shutil.rmtree(dist)
    shutil.copytree(ROOT/"src", dist)
    (dist/"data.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for f in ("recent.json", "smallweb.json"): shutil.copy(ROOT/"data"/f, dist/f)
    opml = (ROOT/"upstream/feeds.opml").read_text(encoding="utf-8")
    q = lambda s: html.escape(s, quote=True)
    add = "".join(f'    <outline type="rss" text="{q(s["name"])}" title="{q(s["name"])}" xmlUrl="{q(s["feed"])}" htmlUrl="{q(s["url"])}" />\n' for s in sources if s["feed"])
    assert opml.count("</body>") == 1
    (dist/"feeds.opml").write_text(opml.replace("  </body>", add+"  </body>") if "  </body>" in opml else opml.replace("</body>", add+"</body>"), encoding="utf-8")
    (dist/".nojekyll").touch()
    return d

if __name__ == "__main__":
    d = build(); print("sources", len(d["sources"]), "works", d["collection"]["work_count"], "calendar", len(d["queue"]), d["queue"][-1]["reading_date"])
