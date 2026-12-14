#!/usr/bin/env bash
# কাজ শুরুর আগে প্রস্তুতি: কাজের ধরন চিনে শুধু সেই কাজের দরকারি ফাইল/ব্রাঞ্চ/টুল তৈরি করে।
# লক্ষ্য: কাজের মাঝখানে "এটা নেই, ওটা নেই" ঠেকে টোকেন নষ্ট না হওয়া।
# ব্যবহার:  GH_TOKEN=... tools/handoff/preflight.sh [novel|verify|media|app|pdf|data|auto]
#   auto (ডিফল্ট): STATE.md ও খাতার সর্বশেষ লাইনের শব্দ দেখে ধরন ঠিক করে।
# একাধিক ধরন একসাথে দেওয়া যায়:  preflight.sh novel media
# টোকেন কোথাও লেখে না; remote URL বদলায় না।
set -uo pipefail
ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"
URL=$(git remote get-url origin | sed 's#https://[^@]*@#https://#')
AUTHURL() { echo "${URL/https:\/\//https://x-access-token:${GH_TOKEN:?GH_TOKEN দরকার}@}"; }
MISSING=(); OK=(); NOTE=()
ok()   { OK+=("$1"); }
miss() { MISSING+=("$1"); }
need_cmd() { command -v "$1" >/dev/null 2>&1 && ok "$1" || miss "$1 (নেই)"; }
need_py()  { python3 -c "import $1" 2>/dev/null && ok "py:$1" || { pip install -q --break-system-packages "$2" >/dev/null 2>&1 && ok "py:$1 (ইনস্টল হলো)" || miss "py:$1 (ইনস্টল ব্যর্থ)"; }; }
quiet() { sed 's/github_pat_[A-Za-z0-9_]*/***/g'; }

# sparse ক্লোনে ফোল্ডার যোগ (পুরো ক্লোন হলে কিছু না করে)
add_paths() {
  if [ "$(git config core.sparseCheckout 2>/dev/null)" = "true" ]; then
    git sparse-checkout add --no-cone "$@" 2>&1 | quiet >/dev/null
    git checkout -q HEAD -- "$@" 2>/dev/null || true
  fi
}
# অন্য ব্রাঞ্চ থেকে নির্দিষ্ট পথ আনা (যেমন verify100) — পুরো ব্রাঞ্চ নয়, শুধু দরকারি পথ
pull_branch_paths() { local br=$1; shift
  git ls-remote --exit-code --heads "$(AUTHURL)" "$br" >/dev/null 2>&1 || { miss "ব্রাঞ্চ $br নেই"; return; }
  git fetch -q --depth 1 "$(AUTHURL)" "$br" 2>&1 | quiet
  git checkout -q FETCH_HEAD -- "$@" 2>/dev/null && ok "ব্রাঞ্চ $br: $*" || miss "ব্রাঞ্চ $br থেকে $* আনা যায়নি"; }
have_file() { [ -e "$1" ] && ok "$1" || miss "$1 (নেই)"; }

prep_novel() {
  add_paths /tools/novel/ /novel/ /tools/audit2/ /quran_events_minified.md /data/
  need_cmd python3; have_file tools/novel/NOVEL_RULES.md
  NOTE+=("পড়ো: tools/novel/NOVEL_RULES.md-এর শুরু; সেভের আগে check.py, flowcheck.py, overlap.py")
}
prep_verify() {
  add_paths /tools/audit2/ /tools/events/ /quran_event_verses.md /quran_non_event_verses.md
  pull_branch_paths verify100 tools/verify100
  need_cmd python3; have_file tools/verify100/NEXT_STEPS.md; have_file quran_event_verses.md
  [ -f tools/verify100/progress.json ] && NOTE+=("অগ্রগতি: $(python3 -c "import sys;print(sys.stdin.read().replace(chr(10),'')[:160])" < tools/verify100/progress.json)")
  NOTE+=("আগে tools/verify100/NEXT_STEPS.md পড়ো; show.py দিয়ে ১০০টি করে পড়ো")
}
prep_media() {
  add_paths /tools/media/ /tools/audio/ /tools/audio-cuts/
  need_cmd python3; need_cmd ffmpeg; need_py PIL pillow
  NOTE+=("ভিডিও কাজ: tools/media/skills/install.sh চালাও, README পড়ো, VIDEO_EDIT_GUIDE.md-এর সার্বজনীন নিয়ম (মাপ = দেওয়া ভিডিওর মাপ)")
  if [ -f tools/media/senses.py ]; then python3 tools/media/senses.py check >/tmp/senses.out 2>&1 && ok "senses check পাস" || { miss "senses check ব্যর্থ (কী/নেট): $(tail -n 1 /tmp/senses.out | python3 -c "import sys;print(sys.stdin.read().strip()[:100])")"; NOTE+=("ব্যর্থ হলে: senses.py local <ফাইল>; কী লাগলে মালিককে এক লাইনে বলো"); }; fi
}
prep_app() {
  add_paths /app.js /axes.js /index.html /sw.js /style.css /data/ /tools/
  need_cmd node; need_cmd python3
  NOTE+=("অ্যাপ বদলালে: CLAUDE.md-এর কাস্টমাইজ ও আয়াত-বসানোর নিয়ম; python3 tools/check-parts-unique.py")
}
prep_pdf() { need_cmd python3; need_cmd pdftotext; need_py reportlab reportlab; need_py docx python-docx; }
prep_data() { add_paths /data/ /tools/; need_cmd python3; need_cmd node; }

# কাজের ধরন ঠিক করা
KINDS=("$@")
if [ ${#KINDS[@]} -eq 0 ] || [ "${KINDS[0]}" = "auto" ]; then
  HINT="$(cat tools/handoff/STATE.md 2>/dev/null) $(bash tools/handoff/log.sh --show 2>/dev/null | sed -n '3,6p') ${TASK_HINT:-}"
  KINDS=()
  echo "$HINT" | grep -qiE 'উপন্যাস|novel|অধ্যায়' && KINDS+=(novel)
  echo "$HINT" | grep -qiE 'যাচাই|ঘটনা|অঘটনা|verify100' && KINDS+=(verify)
  echo "$HINT" | grep -qiE 'অডিও|ভিডিও|audio|video|ইউটিউব' && KINDS+=(media)
  echo "$HINT" | grep -qiE 'অ্যাপ|app\.js|বাটন|কাস্টমাইজ|axes' && KINDS+=(app)
  echo "$HINT" | grep -qiE 'pdf|পিডিএফ|docx|বই' && KINDS+=(pdf)
  [ ${#KINDS[@]} -eq 0 ] && KINDS=(data) && NOTE+=("কাজের ধরন ধরা যায়নি; সাধারণ প্রস্তুতি। নির্দিষ্ট ধরন দিলে ভালো: preflight.sh novel|verify|media|app|pdf|data")
fi
for k in "${KINDS[@]}"; do
  case "$k" in novel) prep_novel;; verify) prep_verify;; media) prep_media;; app) prep_app;; pdf) prep_pdf;; data) prep_data;;
    *) miss "অচেনা ধরন: $k";; esac
done
need_cmd git
echo "── প্রস্তুতি (${KINDS[*]}) ──"
echo "✅ ${OK[*]:-—}"
[ ${#MISSING[@]} -gt 0 ] && printf '❌ %s\n' "${MISSING[@]}"
[ ${#NOTE[@]} -gt 0 ] && printf '➜ %s\n' "${NOTE[@]}"
exit 0
