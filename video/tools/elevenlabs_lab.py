"""ElevenLabs পরীক্ষা: কোটা দেখায়, কণ্ঠ তালিকা করে, বাংলা নমুনা বানায়। কী ছাপে না।"""
import json, os, sys, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(__file__))
from elevenlabs_tts import synth_mp3, mp3_to_wav, API
key = os.environ["ELEVENLABS_API_KEY"]; out = sys.argv[1]; os.makedirs(out, exist_ok=True)
def get(p):
    try:
        with urllib.request.urlopen(urllib.request.Request(API + p, headers={"xi-api-key": key}), timeout=60) as r: return json.load(r)
    except urllib.error.HTTPError as e: return {"error": f"HTTP {e.code}: {e.read().decode(errors='replace')[:200]}"}
rows = []
sub = get("/user/subscription")
rows.append("সাবস্ক্রিপশন: " + (sub.get("error") or f"প্ল্যান {sub.get('tier')}, ব্যবহৃত {sub.get('character_count')} / সীমা {sub.get('character_limit')} অক্ষর, রিসেট unix {sub.get('next_character_count_reset_unix')}"))
v = get("/voices")
voices = v.get("voices", []) if isinstance(v, dict) else []
rows.append(f"অ্যাকাউন্টে কণ্ঠ: {len(voices)}")
for x in voices[:30]:
    lab = x.get("labels") or {}
    rows.append(f"  {x['voice_id']} | {x['name']} | {x.get('category')} | {lab.get('gender')} {lab.get('age')} {lab.get('descriptive')}")
sh = get("/shared-voices?language=bn&page_size=15")
rows.append("লাইব্রেরির বাংলা কণ্ঠ: " + (sh.get("error") or str(len(sh.get("voices", [])))))
for x in sh.get("voices", [])[:15]:
    rows.append(f"  {x.get('voice_id')} | {x.get('name')} | {x.get('gender')} {x.get('age')} {x.get('descriptive')} | ব্যবহার {x.get('usage_character_count_1y')}")
LINES = "সূরা ফীলের ঘটনা। মক্কার ভোরে কাবার সামনে দাঁড়িয়ে ছিল আবরাহার বিশাল হাতির বাহিনী। তখনই আকাশ ভরে উঠল আবাবিল পাখির ঝাঁকে।"
pick = [x for x in voices if x["voice_id"] == "713Bv3p3NNV0DJn7YgBo"]
for x in pick:
    try:
        d = mp3_to_wav(synth_mp3(LINES, x["voice_id"], "eleven_v3", 1.0, key), f"{out}/el_{x['name'].split()[0].lower()}.wav")
        rows.append(f"নমুনা {x['name']}: ঠিক আছে {d:.1f}s")
    except Exception as e: rows.append(f"নমুনা {x['name']}: ব্যর্থ {e}")
open(f"{out}/el_report.md", "w", encoding="utf8").write("\n".join(rows) + "\n"); print("\n".join(rows))
