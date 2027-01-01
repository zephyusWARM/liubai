"""下載與解析 RSS／Atom。只用標準函式庫；外部內容一律當純文字。"""
import datetime as dt, email.utils, html, re, ssl, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
try:  # 舊版 Windows 憑證庫可能缺新根憑證；certifi 只補憑證，不關閉驗證
    import certifi; CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError: CTX = ssl.create_default_context()
UA = "Mozilla/5.0 (compatible; quiet-reader/1.0; personal reading list)"

def fetch(url, limit=5_000_000, timeout=15):
    p = urllib.parse.urlsplit(url)
    if p.scheme not in ("http", "https"): raise ValueError("scheme")
    url = urllib.parse.urlunsplit(p._replace(path=urllib.parse.quote(p.path, safe="/%:@!$&'()*+,;=~-._")))
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as r:
        return r.read(limit), r.url

def parse_date(s):
    s = (s or "").strip()
    if not s: return None
    try: d = email.utils.parsedate_to_datetime(s)
    except Exception:
        try: d = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
        except Exception:
            m = re.match(r"\d{4}-\d{2}-\d{2}", s)
            if not m: return None
            try: d = dt.datetime.fromisoformat(m[0])
            except ValueError: return None
    return d.astimezone(dt.timezone.utc).date().isoformat() if d.tzinfo else d.date().isoformat()

def parse_feed(body, base):
    if b"<!ENTITY" in body[:20000]: raise ValueError("entity declarations refused")
    root = ET.fromstring(body.strip()); out = []
    local = lambda e: e.tag.rsplit("}", 1)[-1].lower()
    for e in root.iter():
        if local(e) not in ("item", "entry"): continue
        title = link = date = None
        for c in e:
            n = local(c)
            if n == "title" and title is None: title = "".join(c.itertext())
            elif n == "link":
                href = c.get("href") or (c.text or "")
                if href.strip() and (link is None or c.get("rel") == "alternate"): link = href.strip()
            elif n in ("pubdate", "published", "date") : date = parse_date(c.text) or date
            elif n == "updated" and not date: date = parse_date(c.text)
        title = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html.unescape(title or ""))).strip()
        link = urllib.parse.urljoin(base, link or "")
        if title and link.startswith(("http://", "https://")): out.append({"title": title[:200], "url": link, "date": date})
    out.sort(key=lambda x: x["date"] or "", reverse=True)
    return out
