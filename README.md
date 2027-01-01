# 留白

每天一篇真正值得讀的文章，附上為何值得讀、讀的時候留意什麼，以及它的限制。

網站：<https://zephyuswarm.github.io/liubai/>

**[頂級洞見來源名單](SOURCES.md)**：最值得挖的書庫、刊物與作者，附維護規則。

## 內容從哪裡來

- `upstream/`：2026 年 10 月「留白」v47 的完整資料快照，原封不動保存。
- `data/sources.json`：2027 年新增的作者與網站。連線核對過網站與代表作標題；沒有逐篇核讀整個網站。
- `data/picks.json`：2027 年新選作品。一位研究者讀完全文評分，另一位沒參與挑選的評審再獨立複讀。標準在 `research/RUBRIC.md`。
- `data/calendar.json`：每日選文的固定排程。舊作先分級，較弱的不排入日曆，仍留在作品收藏。
- `data/smallweb.json`：「萬站漫遊」的網站名單，來自 [Kagi Small Web](https://github.com/kagisearch/smallweb)（MIT，Copyright © 2023 Kagi Search），未經本站核讀。
- `data/recent.json`：書架來源的近期文章標題與連結，每週自動更新。

本站只提供連結與自己撰寫的導讀，不轉載文章全文。作品版權屬各作者。

## 維護

需要 Python 3.12，沒有其他相依套件。

```
python tools/build.py                      # 產生 dist/
python -m unittest discover -s tests       # 檢查
python tools/update_recent.py              # 更新近期新作與漫遊名單
python tools/make_calendar.py 2027-01-01   # 重排未來日期，今天與過去的日期不動
```

推送到 `main` 就會自動發布。公開儲存庫若連續 60 天沒有活動，GitHub 會暫停每週排程，到 Actions 頁重新啟用即可；每日選文不受影響。
