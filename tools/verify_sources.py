"""連線核對新增來源：網站可開、代表作標題與頁面相符、找出可解析的訂閱源。輸出 data/sources.json。"""
import datetime as dt, hashlib, html, json, pathlib, re, sys, urllib.parse
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from feeds import fetch, parse_feed
ROOT = pathlib.Path(__file__).resolve().parent.parent
ns = {}; exec((ROOT/"data/candidates.py").read_text(encoding="utf-8"), ns)
norm = lambda s: re.sub(r"[\W_]+", " ", html.unescape(s).lower().replace("’", "'").replace("'", "")).strip()

def page(url):
    try: body, final = fetch(url, 3_000_000); return body, final, None
    except Exception as e: return b"", url, f"{type(e).__name__}: {e}"[:140]

def find_feed(url, body):
    text = body.decode("utf-8", "replace"); found = []
    for tag in re.findall(r"<link[^>]+>", text, re.I):
        if re.search(r"application/(rss|atom)\+xml", tag, re.I):
            m = re.search(r"href\s*=\s*[\"']?([^\"'\s>]+)", tag, re.I)
            if m and "comments" not in m[1]: found.append(urllib.parse.urljoin(url, html.unescape(m[1])))
    root = url if url.endswith("/") else url + "/"
    found += [urllib.parse.urljoin(root, p) for p in ("feed", "feed.xml", "atom.xml", "rss.xml", "index.xml", "feed/", "rss", "blog/feed.xml", "blog/rss.xml", "/feed.xml", "/atom.xml")]
    for f in list(dict.fromkeys(found))[:10]:
        try:
            items = parse_feed(fetch(f, 6_000_000, 10)[0], f)
            if items: return f, items
        except Exception: pass
    return None, []

def check(c):
    tag, name, url, group, topics, lang, why, caveat, arts = c
    body, final, err = page(url)
    feed, items = find_feed(final, body) if not err else (None, [])
    ok, bad = [], []
    for title, u in arts:
        b, _, e = page(u)
        t = norm(re.sub(r"<[^>]+>", " ", b.decode("utf-8", "replace")))
        (ok if not e and (norm(title) in t or b[:4] == b"%PDF") else bad).append([title, u, e])
    return dict(tag=tag, name=name, url=url, final=final, group=group, topics=topics, language=lang, why=why, caveat=caveat,
                error=err, feed=feed, recent=items[:3], articles=ok, bad_articles=bad)

if __name__ == "__main__":
    with ThreadPoolExecutor(20) as ex: out = list(ex.map(check, ns["C"]))
    keep = []
    for r, c in zip(out, ns["C"]):
        by_hand = r["url"] in ns["BROWSER_OK"]
        arts = [a[:2] for a in (c[8] if by_hand else r["articles"])]
        if not by_hand and (r["error"] or r["bad_articles"]): print("問題", r["name"], r["error"], r["bad_articles"])
        if r["error"] and not by_hand: continue
        keep.append(dict(id=hashlib.sha1(r["url"].encode()).hexdigest()[:12], origin="user_list" if r["tag"] == "user" else "discovered",
            **{k: r[k] for k in ("name", "url", "group", "topics", "language", "why", "caveat")}, articles=arts,
            feed=None if any(k in r["name"] for k in ns["FEED_SKIP"]) else r["feed"], checked_by="browser" if by_hand else "script", checked_on=dt.date.today().isoformat()))
    (ROOT/"data/sources.json").write_text(json.dumps(keep, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(keep), "/", len(out), "收錄；訂閱源", sum(bool(k["feed"]) for k in keep), "；代表作", sum(len(k["articles"]) for k in keep))
