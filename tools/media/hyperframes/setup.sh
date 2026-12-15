#!/usr/bin/env bash
# HyperFrames (HeyGen, Apache-2.0) এই সীমিত-নেটওয়ার্ক কনটেইনারে চালানোর ব্যবস্থা। যাচাই: ২০২৬-১২-১৫।
# সমস্যা ও সমাধান:
#  ১) Chrome-headless-shell ডাউনলোড (storage.googleapis.com) বন্ধ -> npm-এর ভেতরের Chromium (@sparticuz/chromium) ব্যবহার
#  ২) GSAP CDN (jsdelivr) বন্ধ -> npm থেকে gsap নামিয়ে প্রজেক্টে assets/gsap.min.js হিসেবে রাখো
# ব্যবহার: source tools/media/hyperframes/setup.sh   (তারপর: hf-new নাম | hf-render)
set -e
export HF_ENV=${HF_ENV:-$HOME/.cache/hyperframes-env}
mkdir -p "$HF_ENV" && cd "$HF_ENV"
[ -d node_modules/hyperframes ] || npm i --silent hyperframes gsap @sparticuz/chromium
[ -x /tmp/chromium ] || node -e "import('@sparticuz/chromium').then(async m=>console.log(await m.default.executablePath()))" >/dev/null
export HYPERFRAMES_BROWSER_PATH=/tmp/chromium
hf-new() { # hf-new নাম : নতুন প্রজেক্ট, লোকাল gsap ও বাংলা ফন্টসহ
  ( cd "$PWD" && "$HF_ENV/node_modules/.bin/hyperframes" init "$1" --non-interactive >/dev/null && mkdir -p "$1/assets" \
    && cp "$HF_ENV/node_modules/gsap/dist/gsap.min.js" "$1/assets/" \
    && cp "$(dirname "${BASH_SOURCE[0]:-$0}")/../fonts/"*.ttf "$1/assets/" 2>/dev/null; echo "প্রজেক্ট: $1 (index.html-এ <script src=assets/gsap.min.js>, @font-face assets/HindSiliguri-Bold.ttf)" )
}
hf-render() { "$HF_ENV/node_modules/.bin/hyperframes" render "$@"; }  # প্রজেক্ট-ফোল্ডার থেকে চালাও
echo "HyperFrames প্রস্তুত। HYPERFRAMES_BROWSER_PATH=$HYPERFRAMES_BROWSER_PATH"
