#!/bin/sh
# 重排、建置、測試都通過才提交推送：sh tools/publish.sh "訊息"
set -e
export PYTHONUTF8=1
python tools/make_calendar.py 2027-01-01
python tools/build.py
python -m unittest discover -s tests
git add -A
git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git push -q
