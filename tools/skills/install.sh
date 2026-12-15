#!/usr/bin/env bash
# vendored স্কিলগুলো ~/.claude/skills-এ বসায় (Claude Code)। অফলাইনে চলে; graphify CLI-র জন্য pip লাগে।
set -e
D=${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}; V="$(cd "$(dirname "$0")" && pwd)/vendored"; mkdir -p "$D"
for s in "$V"/superpowers/*/; do cp -r "$s" "$D/$(basename "$s")"; done   # ১৫টি আলাদা স্কিল
for n in unslop-ui graphify impeccable; do mkdir -p "$D/$n"; cp -r "$V/$n/." "$D/$n/"; done
mkdir -p "$D/reverse-engineer-anything"; cp -r "$V/rea/." "$D/reverse-engineer-anything/"
pip install -q --break-system-packages graphifyy 2>&1 | tail -1 || true
echo "বসানো হয়েছে: $D"
