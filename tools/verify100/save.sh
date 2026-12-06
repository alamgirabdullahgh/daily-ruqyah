#!/usr/bin/env bash
# ব্যবহার: GH_TOKEN=... tools/verify100/save.sh <কতটুকু পড়া হলো(সংখ্যা)> "<খাতার বার্তা>"
set -euo pipefail; cd "$(git rev-parse --show-toplevel)"
python3 - "$1" <<'P'
import json,sys
p='tools/verify100/progress.json'; d=json.load(open(p)); d['aghotona']['done_upto']=int(sys.argv[1]); json.dump(d,open(p,'w'),ensure_ascii=False)
P
git add tools/verify100; git commit -qm "verify100: অঘটনা সারি ১–$1 পড়া শেষ"
git push -q "https://x-access-token:${GH_TOKEN}@github.com/alamgirabdullahgh/daily-ruqyah.git" HEAD:refs/heads/verify100 2>&1 | sed 's/github_pat_[A-Za-z0-9_]*/***/g' || true
tools/handoff/log.sh "১০০% যাচাই: অঘটনা আয়াত পড়া" doing "$2" 2>&1 | sed 's/github_pat_[A-Za-z0-9_]*/***/g' | tail -2
