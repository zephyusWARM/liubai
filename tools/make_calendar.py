"""把通過的新選與分級後的舊作排成日曆，寫入 data/calendar.json。
規則固定、可重跑；今天與過去的日期不改動。用法：python make_calendar.py 2027-01-01"""
import datetime as dt, json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
read = lambda p: json.loads((ROOT/p).read_text(encoding="utf-8"))

def schedule(pool, first, kept=()):
    """pool 每筆：id, authors, topic, language, rank（小者優先）, long。逐日挑扣分最少者。"""
    left, days = [p for p in pool if p["id"] not in {k["work"] for k in kept}], list(kept)
    meta = {p["id"]: p for p in pool}; out = [meta[k["work"]] for k in kept if k["work"] in meta]
    day = dt.date.fromisoformat(days[-1]["date"]) + dt.timedelta(1) if days else first
    while left:
        def cost(p):
            c = p["rank"]
            for back, prev in enumerate(reversed(out[-28:]), 1):
                if set(p["authors"]) & set(prev["authors"]): c += 400
                if back <= 4 and p["topic"] == prev["topic"]: c += 60/back
            if [x["language"] for x in out[-2:]].count(p["language"]) == 2: c += 12
            if p["language"][:2] not in ("en", "zh"): c += 45  # 中英文優先，其他語言往後排
            if p["new"] and out and out[-1]["new"]: c += 25
            if p["long"] and day.weekday() < 5: c += 40
            return c, p["id"]
        best = min(left, key=cost); left.remove(best); out.append(best)
        days.append({"date": day.isoformat(), "work": best["id"]}); day += dt.timedelta(1)
    return days

def pool():
    up, tiers = read("upstream/data.json"), {w["id"]: w for w in read("data/tiers.json")}
    held, rows = [], []
    for p in read("data/picks.json"):
        rows.append(dict(id=p["id"], authors=p["authors"], topic=p["topic"], language=p["language"], new=True, rank=60-2*(p["total"]-19), long=p["words"] > (14000 if p["language"][:2] in ("zh","ja","ko") else 8000)))
    for e in up["collection"]["entries"]:
        t = tiers.get(e["id"])
        if not t: continue
        if t["tier"] == 3 or t["link"] in ("dead", "paywall"): held.append(e["id"]); continue
        m = e.get("reading_minutes_estimate")
        rows.append(dict(id=e["id"], authors=e["authors"], topic=e.get("topic") or "", language=e["language"], new=False, rank=50 if t["tier"] == 1 else 110, long=isinstance(m, list) and m[-1] > 35))
    return rows, held

if __name__ == "__main__":
    f, first = ROOT/"data/calendar.json", dt.date.fromisoformat(sys.argv[1])
    today = dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).date().isoformat()
    kept = [d for d in (read("data/calendar.json")["days"] if f.exists() else []) if d["date"] <= today]
    rows, held = pool(); days = schedule(rows, first, kept)
    f.write_text(json.dumps({"start": days[0]["date"], "reviewed": today, "held_back": held, "days": days}, ensure_ascii=False, indent=0), encoding="utf-8")
    print(len(days), "天，至", days[-1]["date"], "；保留不排", len(held))
