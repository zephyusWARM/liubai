import datetime as dt, json, pathlib, sys, unittest
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT/"tools"))
import build, feeds, make_calendar, merge_picks, update_recent

class Site(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.d = build.build()
    def test_每天最多一篇且不重複(self):
        days = [q["reading_date"] for q in self.d["queue"]]; urls = [q["url"] for q in self.d["queue"]]
        self.assertEqual(len(days), len(set(days))); self.assertEqual(len(urls), len(set(urls))); self.assertEqual(days, sorted(days))
    def test_新一季逐日連續(self):
        s = [dt.date.fromisoformat(q["reading_date"]) for q in self.d["queue"] if q["reading_date"] >= self.d["seasonStart"]]
        self.assertTrue(s); self.assertEqual(s, [s[0]+dt.timedelta(i) for i in range(len(s))])
    def test_日選卡片有讀者需要的欄位(self):
        for q in (q for q in self.d["queue"] if q["reading_date"] >= self.d["seasonStart"]):
            for k in ("title", "author", "guide", "caveat", "url"): self.assertTrue(q[k], (q["reading_date"], k))
    def test_連結都是網址且沒有原平台殘留(self):
        for e in self.d["collection"]["entries"]: self.assertTrue(e["url"].startswith("http"), e["id"])
        for f in (ROOT/"dist").rglob("*"):
            if f.suffix in (".html", ".js", ".json"): self.assertNotIn("mauvevale11", f.read_text(encoding="utf-8"), f)
    def test_收藏與來源不重複(self):
        ids = [e["id"] for e in self.d["collection"]["entries"]]; self.assertEqual(len(ids), len(set(ids)))
        names = [s["id"] for s in self.d["sources"]]; self.assertEqual(len(names), len(set(names)))

class Calendar(unittest.TestCase):
    def test_同作者隔開_且保留過去(self):
        pool = [dict(id=f"w{i}", authors=[f"a{i%40}"], topic=f"t{i%7}", language="en", new=i%2 == 0, rank=i%5, long=False) for i in range(80)]
        kept = [{"date": "2027-01-01", "work": "w5"}]
        days = make_calendar.schedule(pool, dt.date(2027, 1, 1), kept)
        self.assertEqual(days[0], kept[0]); self.assertEqual(len({d["work"] for d in days}), 80)
        last = {}
        for i, d in enumerate(days[:60]):
            a = int(d["work"][1:]) % 40
            if a in last: self.assertGreater(i-last[a], 14)
            last[a] = i

class Merge(unittest.TestCase):
    P = dict(url="https://e.org/a", title="t", why_read="錯", objection="甲", scores=dict.fromkeys(merge_picks.AXES, 4))
    def run_one(self, **j): return merge_picks.merge([self.P, self.P], {"e.org/a": dict(dict(verdict="accept", scores=dict.fromkeys(merge_picks.AXES, 4), fixes={"why_read": "對", "id": "x"}), **j)}, "d")
    def test_套用修正且去重(self):
        r = self.run_one(); self.assertEqual(len(r), 1); self.assertEqual(r[0]["why_read"], "對"); self.assertTrue(r[0]["id"].startswith("pick-"))
    def test_退件與未達門檻不收(self):
        self.assertEqual(self.run_one(verdict="reject"), []); self.assertEqual(self.run_one(verdict="unread"), [])
        self.assertEqual(self.run_one(scores=dict(dict.fromkeys(merge_picks.AXES, 5), insight=3)), [])

class Feeds(unittest.TestCase):
    def test_解析rss與atom(self):
        rss = b"<rss><channel><item><title>A &amp;lt;b&amp;gt;x</title><link>/p</link><pubDate>Fri, 01 Jan 2027 00:00:00 GMT</pubDate></item></channel></rss>"
        self.assertEqual(feeds.parse_feed(rss, "https://e.org/")[0]["url"], "https://e.org/p")
        atom = b'<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>T</title><link rel="alternate" href="https://e.org/a"/><updated>2026-12-31T20:00:00Z</updated></entry></feed>'
        self.assertEqual(feeds.parse_feed(atom, "x"), [{"title": "T", "url": "https://e.org/a", "date": "2026-12-31"}])
    def test_拒絕實體宣告與非網址(self):
        with self.assertRaises(ValueError): feeds.parse_feed(b'<!DOCTYPE x [<!ENTITY a "b">]><rss/>', "x")
        self.assertEqual(feeds.parse_feed(b"<rss><item><title>t</title><link>javascript:alert(1)</link></item></rss>", ""), [])
    def test_由訂閱源推回首頁(self):
        self.assertEqual(update_recent.site_of("https://a.org/blog/index.xml"), "https://a.org/blog/")
        self.assertEqual(update_recent.site_of("https://medium.com/feed/@x"), "https://medium.com/@x")
        self.assertIsNone(update_recent.site_of("https://feeds.feedburner.com/x"))
        self.assertIsNone(update_recent.site_of("https://a.org/someone@example.com/feed"))

if __name__ == "__main__": unittest.main()
