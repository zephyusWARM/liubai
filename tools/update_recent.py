"""更新 data/recent.json（書架近期新作）與 data/smallweb.json（萬站漫遊）。連網失敗時保留舊檔。"""
import datetime as dt, json, pathlib, re, sys, urllib.parse
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from feeds import fetch, parse_feed
ROOT = pathlib.Path(__file__).resolve().parent.parent
SMALLWEB = "https://raw.githubusercontent.com/kagisearch/smallweb/main/smallweb.txt"
FEED_HOSTS = ("feeds.feedburner.com", "feedburner.com", "feeds.feedblitz.com", "kill-the-newsletter.com", "rsshub.app", "www.youtube.com")

def site_of(feed):
    """由訂閱網址推回網站首頁：去掉最後的訂閱檔名，保留部落格所在目錄。"""
    p = urllib.parse.urlsplit(feed.strip())
    if p.scheme not in ("http", "https") or p.netloc in FEED_HOSTS: return None
    if re.search(r"[^/@]+@[^/]+\.[a-z]+", p.netloc + p.path, re.I): return None  # 網址裡含電子郵件，不公開
    if p.netloc == "medium.com": return "https://medium.com" + p.path.replace("/feed/", "/", 1)
    parts = [x for x in p.path.split("/") if x]
    while parts and re.search(r"(rss|atom|feed|index|\.xml|\.rdf|\.json|\.php|^posts?$|^default$)", parts[-1], re.I): parts.pop()
    return f"{p.scheme}://{p.netloc}/" + ("/".join(parts) + "/" if parts else "")

def smallweb():
    sites = sorted({s for l in fetch(SMALLWEB)[0].decode("utf-8", "replace").splitlines() if l.strip() and (s := site_of(l))})
    assert len(sites) > 10000, "名單異常縮小，不覆寫"
    return {"source": "https://github.com/kagisearch/smallweb", "license": "MIT, Copyright (c) 2023 Kagi Search", "generated": today(), "sites": sites}

today = lambda: dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).date().isoformat()

def feeds():
    old = [(o.get("text"), o.get("xmlUrl")) for o in ET.parse(ROOT/"upstream/feeds.opml").getroot().iter("outline") if o.get("xmlUrl")]
    new = [(s["name"], s["feed"]) for s in json.loads((ROOT/"data/sources.json").read_text(encoding="utf-8")) if s["feed"]]
    return list({u: n for n, u in old + new}.items())

def recent():
    lo, hi = (dt.date.fromisoformat(today())-dt.timedelta(days=120)).isoformat(), today()
    def one(f):
        try: return [dict(title=i["title"], url=i["url"], date=i["date"], source=f[1]) for i in parse_feed(*fetch(f[0], 12_000_000, 12)) if i["date"] and lo <= i["date"] <= hi][:4]
        except Exception as e: print("跳過", f[1], f"{type(e).__name__}: {e}"[:110]); return None
    fs = feeds()
    with ThreadPoolExecutor(16) as ex: got = list(ex.map(one, fs))
    ok = [g for g in got if g is not None]
    assert len(ok) >= len(fs)/2, "過半訂閱源失敗，不覆寫"
    return {"generated": today(), "feedsTotal": len(fs), "feedsOk": len(ok), "items": sorted({i["url"]: i for g in ok for i in g}.values(), key=lambda i: (i["date"], i["source"]), reverse=True)}

if __name__ == "__main__":
    for name, make in (("smallweb", smallweb), ("recent", recent)):
        f = ROOT/"data"/f"{name}.json"
        try: f.write_text(json.dumps(make(), ensure_ascii=False, separators=(",", ":")), encoding="utf-8"); print(name, "已更新", f.stat().st_size)
        except Exception as e:
            if not f.exists(): raise
            print(name, "沿用舊檔：", e)
