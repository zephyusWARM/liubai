"""去掉評分與排序，產生給評審的盲審清單：python blind.py round1/A round1/B -> research/judge/in_AB.json"""
import json, pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent/"research"; out = []
for a in sys.argv[1:]:
    for p in json.loads((R/f"{a}.json").read_text(encoding="utf-8"))["accepted"]: out.append({k: p.get(k) for k in ("title","url","authors","source_name","language","published","words","read_scope","topic","why_read","guide","caveat","question")})
out = list({p["url"].split("://")[-1].rstrip("/"): p for p in out}.values())
out.sort(key=lambda p: p["url"][::-1]); f = R/"judge"/("in_"+"".join(a[-1] for a in sys.argv[1:])+".json")
f.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8"); print(f.name, len(out))
