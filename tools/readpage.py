"""讀一個公開網頁（或 PDF）的正文：python readpage.py URL [起始字元] [長度]"""
import html, io, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from feeds import fetch
sys.stdout.reconfigure(encoding="utf-8")
body, final = fetch(sys.argv[1], 20_000_000, 30)
if body[:4] == b"%PDF":
    from pypdf import PdfReader
    text = "\n".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(body)).pages)
else:
    m = re.search(rb"charset=[\"']?([\w-]+)", body[:3000])
    try: t = body.decode(m[1].decode() if m else "utf-8", "replace")
    except LookupError: t = body.decode("utf-8", "replace")
    title = re.search(r"<title[^>]*>(.*?)</title>", t, re.S | re.I)
    t = re.sub(r"<(script|style|noscript|svg|nav|footer)\b.*?</\1>", " ", t, flags=re.S | re.I)
    t = re.sub(r"</(p|div|h\d|li|tr|blockquote)>|<br[^>]*>", "\n", t, flags=re.I)
    text = (title[1].strip() + "\n\n" if title else "") + html.unescape(re.sub(r"<[^>]+>", "", t))
text = re.sub(r"[ \t\xa0]+", " ", text); text = re.sub(r"\n\s*\n+", "\n\n", text).strip()
a = int(sys.argv[2]) if len(sys.argv) > 2 else 0; n = int(sys.argv[3]) if len(sys.argv) > 3 else 25000
cjk = len(re.findall(r"[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]", text)); words = len(re.findall(r"[A-Za-zÀ-ÿ']+", text))
print(f"[{final}] 全文 {len(text)} 字元，約 {words} 詞 + {cjk} 個中日韓字；顯示 {a}–{min(a+n,len(text))}\n"); print(text[a:a+n])
