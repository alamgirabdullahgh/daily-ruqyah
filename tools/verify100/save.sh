#!/usr/bin/env bash
# ব্যবহার: GH_TOKEN=... tools/verify100/save.sh <ghotona|aghotona> <কতটুকু পড়া হলো(সংখ্যা)> "<খাতার বার্তা>"
set -euo pipefail; cd "$(git rev-parse --show-toplevel)"
K=$1; N=$2
python3 - "$K" "$N" <<'P'
import json,sys
p='tools/verify100/progress.json'; d=json.load(open(p)); d[sys.argv[1]]['done_upto']=int(sys.argv[2]); json.dump(d,open(p,'w'),ensure_ascii=False)
P
git add tools/verify100; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "verify100: $K সারি ১–$N পড়া শেষ"
git push -q "https://x-access-token:${GH_TOKEN}@github.com/alamgirabdullahgh/daily-ruqyah.git" HEAD:refs/heads/verify100 2>&1 | sed 's/github_pat_[A-Za-z0-9_]*/***/g' || true
tools/handoff/log.sh "১০০% যাচাই: $K আয়াত পড়া" doing "$3" 2>&1 | sed 's/github_pat_[A-Za-z0-9_]*/***/g' | tail -1
