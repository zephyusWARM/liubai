"""把研究者初選與獨立複審合併成 data/picks.json。只收複審通過且自評也過門檻者；複審的事實修正直接套用。"""
import hashlib, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent; R = ROOT/"research"
AXES = ("insight", "reasoning", "transfer", "durability", "craft")
FIXABLE = {"title", "url", "authors", "source_name", "source_url", "language", "published", "words", "read_scope", "topic", "why_read", "guide", "caveat", "question"}
key = lambda u: u.split("://")[-1].rstrip("/")
FIELDS = {"A": "研究與學習", "B": "科技與人工智慧", "C": "社會與制度", "D": "文學與語言", "E": "科學與自然"}
COLLECTION_ONLY = {  # 留在收藏，不排入每日一讀
    "yalereview.org/article/garth-greenwell-philip-roth",  # 大量露骨描寫
    "www.zeno.org/Philosophie/M/Mach,+Ernst/Erkenntnis+und+Irrtum/Erkenntnis+und+Irrtum",  # 德文掃描書
}
passes = lambda s: s["insight"] >= 4 and s["reasoning"] >= 3 and sum(s[a] for a in AXES) >= 19

def merge(proposed, judged, day):
    out, seen = [], set()
    for p in proposed:
        j = judged.get(key(p["url"]))
        if not j or j["verdict"] != "accept" or not passes(j["scores"]) or key(p["url"]) in seen: continue
        seen.add(key(p["url"])); q = dict(p)
        for k, v in (j.get("fixes") or {}).items():
            k = "url" if k == "fix_url" else k
            if k in FIXABLE and v: q[k] = [v] if k == "authors" and isinstance(v, str) else v
        total = (sum(p["scores"][a] for a in AXES)+sum(j["scores"][a] for a in AXES))/2
        q.update(id="pick-"+hashlib.sha1(key(p["url"]).encode()).hexdigest()[:12], total=total, objection=j.get("objection") or p["objection"],
                 content_notes=j.get("content_notes") or [], reviewed_on=day)
        if j.get("field"): q["field"] = j["field"]
        q.pop("scores"); out.append(q)
    return sorted(out, key=lambda q: (-q["total"], q["id"]))

if __name__ == "__main__":
    read = lambda f: json.loads(f.read_text(encoding="utf-8"))
    proposed = [dict(p, field=FIELDS.get(f.stem, "社會與制度"), daily=key(p["url"]) not in COLLECTION_ONLY)
                for f in sorted((R/"round1").glob("*.json")) for p in read(f)["accepted"]]
    judged = {key(w["url"]): w for f in sorted((R/"judge").glob("out_*.json")) for w in read(f)["works"]}
    picks = merge(proposed, judged, "2027-01-01")
    (ROOT/"data/picks.json").write_text(json.dumps(picks, ensure_ascii=False, indent=1), encoding="utf-8")
    print("初選", len({key(p["url"]) for p in proposed}), "已審", len(judged), "收", len(picks))
