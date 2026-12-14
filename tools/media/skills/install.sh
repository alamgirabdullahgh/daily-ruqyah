#!/usr/bin/env bash
# ভিডিও/থ্রিডি/মোশন-গ্রাফিক্সের হাই-লেভেল স্কিল GitHub থেকে নামায় (শ্যালো ক্লোন, ~/skills-media-এ)।
# ব্যবহার: tools/media/skills/install.sh   (টোকেন লাগে না, সব পাবলিক রিপো)
set -uo pipefail
D=${SKILLS_DIR:-$HOME/skills-media}; mkdir -p "$D"; cd "$D"
get(){ [ -d "$2/.git" ] && { echo "✅ আছে: $2"; return; }; git clone -q --depth 1 "https://github.com/$1.git" "$2" 2>&1 | tail -1; [ -d "$2/.git" ] && echo "✅ নামানো: $2" || echo "❌ ব্যর্থ: $1"; }
get kajisho5/ffmpeg-skill ffmpeg-skill          # ৪২ টুল: কাট, ফিট, ক্যাপশন, লাউডনেস, ডেলিভারি-চেক (python3 scripts/*.py)
get WhiteTowerAI/cut-as-code cut-as-code        # কাট, কালার-গ্রেড, ক্যাপশন, কনটেন্ট-কার্ড, মোশন-গ্রাফিক্স, বি-রোল
get kajisho5/color-grading-skill color-grading-skill
get kajisho5/motion-graphics-skill motion-graphics-skill
get kajisho5/subtitle-skill subtitle-skill
get kajisho5/remotion-ffmpeg-skill remotion-ffmpeg-skill
get remotion-dev/skills remotion-skills         # Remotion (React দিয়ে মোশন গ্রাফিক্স) — লাইসেন্স: remotion.dev/license দেখো
get CloudAI-X/threejs-skills threejs-skills     # থ্রিডি (three.js): দৃশ্য, আলো, ম্যাটেরিয়াল, শেডার, অ্যানিমেশন, পোস্ট-প্রসেসিং
echo "ফোল্ডার: $D"
