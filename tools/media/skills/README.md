# ভিডিও স্কিল-ভান্ডার (GitHub থেকে খোঁজা, ২০২৬-১২-১৪)
কাজ শুরুর আগে: `tools/media/skills/install.sh` চালাও, তারপর নিচের তালিকা থেকে কাজের স্কিলের `SKILL.md` পড়ো (`vendored/`-এ কপি আছে; পূর্ণ স্ক্রিপ্ট `~/skills-media`-এ)। নেট না থাকলে `vendored/` পড়ে পদ্ধতি নাও।

| কাজ | স্কিল (উৎস রিপো) | লাইসেন্স |
|---|---|---|
| কাট, জোড়া, মাপ, ডেলিভারি-চেক, লাউডনেস, ফ্রেম-ছক | ffmpeg-skill (kajisho5) | MIT |
| ওয়ার্কফ্লো: বোঝা→কাট→ক্যাপশন→কার্ড→গ্রেড | cut-as-code (WhiteTowerAI): video-understand, video-cut, video-add-captions, video-add-content-cards, video-add-motion-graphics, video-add-b-roll, video-color-grade, video-to-shorts, video-edit-compare | MIT |
| সিনেমাটিক কালার গ্রেড, LUT | color-grading-skill; cutascode-video-color-grade | MIT |
| মোশন গ্রাফিক্স (লোয়ার-থার্ড, কার্ড, ট্রানজিশন) | motion-graphics-skill; remotion-best-practices (+remotion-ffmpeg-skill: সাইলেন্স/বিট-ভিত্তিক) | MIT / Remotion লাইসেন্স |
| সাবটাইটেল (শব্দ-হাইলাইট) | subtitle-skill; cutascode-video-add-captions | MIT |
| থ্রিডি দৃশ্য/অবজেক্ট | three.js স্কিল (fundamentals, animation, lighting, materials, shaders, postprocessing, loaders, asset-pipeline) — headless Chrome/playwright দিয়ে ফ্রেম রেন্ডার → ffmpeg | MIT |
| ব্লেন্ডার থ্রিডি | `pip install bpy` (pypi খোলা) বা Blender-MCP (ahujasid/blender-mcp, ১৩.৭k★); এই কনটেইনারে চলে কি না আগে পরীক্ষা করো | — |
| রিয়েলিস্টিক ভিডিও | আসল ফুটেজ + কালার গ্রেড/ডিনয়েজ/স্ট্যাবিলাইজ/শার্পেন (ffmpeg-skill) ✔️। ⚠️ শূন্য থেকে ফটোরিয়াল ভিডিও বানানোর এআই মডেল এখানে নেই; মালিককে সৎভাবে বলো ও আসল ফুটেজ/স্টক চাও | — |

## টুল পরিবেশ (পরীক্ষিত)
- `ffmpeg-skill` ডক্টর পাস (ffmpeg 6.1, ৯৪ ক্ষমতা; Whisper/Parakeet নেই, ট্রান্সক্রিপ্টে আগের `asr.py` sherpa-onnx)।
- Remotion/three.js রেন্ডারে Chrome লাগে: `preflight.sh media` শেষে playwright chromium আছে কি না দেখো, না থাকলে PIL+ffmpeg পাইপ (`r.py` পদ্ধতি)।
