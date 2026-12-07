#!/usr/bin/env python3
"""বাংলা কণ্ঠ বানানোর স্ক্রিপ্ট (Cartesia Sonic)।

ইনপুট: JSON ফাইল, তালিকা [{"id": "s01", "text": "বাংলা বাক্য"}, ...]
আউটপুট: <out_dir>/<id>.wav  এবং <out_dir>/manifest.json (প্রতিটির সময়-দৈর্ঘ্যসহ)

API কী শুধু পরিবেশ-চলক CARTESIA_API_KEY থেকে আসে; কোথাও ছাপা বা লেখা হয় না।
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

API = "https://api.cartesia.ai/tts/bytes"
VERSION = "2026-08-14"


import re
def story_style(t, ms=350):
    """গল্পকথকের ছাঁদ: সেমিকোলনকে কমা (স্বাভাবিক যতি) আর বাক্যের শেষে (। ?) ছোট বিরতি।
    voice lab (২০২৬-১২-০৭) অনুযায়ী ০.৮৫ গতির সঙ্গে এটাই সুরের ওঠানামা সবচেয়ে বেশি দিয়েছে।"""
    t = t.replace(";", ",")
    return re.sub(r"([।?])\s+", lambda m: f'{m.group(1)}<break time="{ms}ms"/> ', t)


def synth(text, voice_id, model, speed, key, emotion=None, volume=None):
    body = {
        "model_id": model,
        "transcript": text,
        "voice": {"id": voice_id},
        "language": "bn",
        "output_format": {"container": "wav", "encoding": "pcm_s16le", "sample_rate": 44100},
        "generation_config": {"speed": speed},
    }
    if emotion: body["generation_config"]["emotion"] = emotion
    if volume: body["generation_config"]["volume"] = volume
    req = urllib.request.Request(
        API,
        data=json.dumps(body).encode(),
        headers={
            "Authorization": "Bearer " + key,
            "Cartesia-Version": VERSION,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:300]
            last = f"HTTP {e.code}: {msg}"
            if e.code in (429, 500, 502, 503):
                time.sleep(2 * (attempt + 1))
                continue
            break
        except urllib.error.URLError as e:
            last = f"URLError: {e.reason}"
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(last)


def main():
    if len(sys.argv) < 3:
        sys.exit("ব্যবহার: cartesia_tts.py <scenes.json> <out_dir> [voice_id] [model] [speed]")
    scenes_path, out_dir = sys.argv[1], sys.argv[2]
    voice_id = sys.argv[3] if len(sys.argv) > 3 else ""
    model = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] else "sonic-3.6"
    speed = float(sys.argv[5]) if len(sys.argv) > 5 and sys.argv[5] else 1.0
    key = os.environ.get("CARTESIA_API_KEY", "")
    if not key:
        sys.exit("CARTESIA_API_KEY সিক্রেট পাওয়া যায়নি")
    if not voice_id:
        sys.exit("voice_id দিতে হবে (play.cartesia.ai/voices থেকে বাংলায় ভালো লাগা কণ্ঠের আইডি)")
    scenes = json.load(open(scenes_path, encoding="utf-8"))
    if isinstance(scenes, dict):  # অধ্যায়-ফাইল (chNNN.json): ভূমিকা + দৃশ্য
        scenes = ([scenes["intro"]] if scenes.get("intro") else []) + scenes["scenes"]
    os.makedirs(out_dir, exist_ok=True)
    manifest = []
    for s in scenes:
        sid, text = s["id"], (s.get("speak") or s["text"]).strip()  # কণ্ঠ শুধু speak পড়ে (আয়াত নম্বর বাদ)
        data = synth(story_style(text) if os.environ.get("VOICE_STYLE", "story") == "story" else text, voice_id, model, float(s.get("speed") or speed), key, s.get("emotion"), s.get("volume"))  # দৃশ্য-ভিত্তিক সুর (থাকলে)
        path = os.path.join(out_dir, f"{sid}.wav")
        with open(path, "wb") as f:
            f.write(data)
        # /tts/bytes-এর WAV হেডারে দৈর্ঘ্য ভুল থাকে; ফাইল-আকার থেকে মাপি (৪৪১০০ Hz, ১৬-বিট, মনো)
        dur = (os.path.getsize(path) - 44) / (44100 * 2)
        manifest.append({"id": sid, "file": f"{sid}.wav", "seconds": round(dur, 3), "chars": len(text)})
        print(f"{sid}: {dur:.2f}s ({len(text)} অক্ষর)")
    json.dump(manifest, open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"মোট {len(manifest)} টি দৃশ্য, {sum(m['seconds'] for m in manifest):.1f} সেকেন্ড")


if __name__ == "__main__":
    main()
