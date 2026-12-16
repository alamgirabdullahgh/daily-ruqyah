#!/usr/bin/env python3
"""বাংলা কণ্ঠ (ElevenLabs)। cartesia_tts.py-র মতোই ইনপুট/আউটপুট: <scenes.json> <out_dir> [voice_id] [model] [speed]
আউটপুট: <out_dir>/<id>.wav (৪৪১০০ Hz, ১৬-বিট, মনো) + manifest.json। API কী শুধু ELEVENLABS_API_KEY পরিবেশ-চলক থেকে।"""
import json, os, re, subprocess, sys, time, urllib.error, urllib.request, wave

API = "https://api.elevenlabs.io/v1"
_idx = 0  # চালু কী-র ক্রম; কোটা শেষ হলে পরেরটায় যায় ও পরের দৃশ্যেও সেটাই চলে


def load_keys():
    """অ্যাকাউন্টের নাম অনুযায়ী ক্রমে (ফাঁকা বাদ, একই কী দুবার নয়)। কী কখনো প্রিন্ট হয় না।
    ALAMGIRABDULLAHMAIL_EL আসে ELEVENLABS_API_KEY সিক্রেট থেকে (ওয়ার্কফ্লোতে ম্যাপ করা)"""
    names = [
        "ALAMGIRABDULLAHMAIL_EL",
        "ABRAR2001FAHAD_EL",
        "ALAMGIRABDULLAHOFFICIAL_EL",
        "TALABAH2022_EL",
        "RUQYAHMEDICALCENTER_EL",
        "RAQIALAMGIRABDULLAH_EL",
        "NOORFASHIONKNITWEAR_EL",
        "NOORFASHIONKNITWEARMAIL_EL",
    ] + [f"ELEVENLABS_API_KEY_{i}" for i in range(2, 21)] + ["ELEVENLABS_API_KEY"]
    keys = []
    for n in names:
        v = os.environ.get(n, "").strip()
        if v and v not in keys: keys.append(v)
    return keys


def _quota_or_bad_key(code, msg):
    """কোটা শেষ / কী অচল হলে True: তখন পরের কী-তে যেতে হবে। সাধারণ ব্যস্ততার ৪২৯ নয়"""
    m = msg.lower()
    if code in (401, 402, 403): return True
    return code == 429 and ("quota" in m or "credit" in m) and "concurrent" not in m


def story_style(t):
    return t.replace(";", ",")


def synth_mp3(text, voice_id, model, speed, key, stability=0.5):
    """key: একটা কী (str) বা কী-র তালিকা। কোটা শেষ হলে পরের কী-তে সুইচ করে"""
    global _idx
    keys = [key] if isinstance(key, str) else list(key)
    body = {"text": text, "model_id": model,
            "voice_settings": {"stability": stability, "similarity_boost": 0.75, "speed": speed}}
    if model != "eleven_v3":  # v3 নিজেই ভাষা ধরে
        body["language_code"] = "bn"
    elif "speed" in body["voice_settings"]:
        body["voice_settings"].pop("speed")  # v3-তে গতি-সেটিং নেই
    last = None
    while _idx < len(keys):
        req = urllib.request.Request(f"{API}/text-to-speech/{voice_id}?output_format=mp3_44100_128",
                                     data=json.dumps(body).encode(), method="POST",
                                     headers={"xi-api-key": keys[_idx], "Content-Type": "application/json", "Accept": "audio/mpeg"})
        switch = False
        for attempt in range(5):
            try:
                with urllib.request.urlopen(req, timeout=180) as r:
                    return r.read()
            except urllib.error.HTTPError as e:
                msg = e.read().decode(errors="replace")[:300]
                last = f"HTTP {e.code}: {msg}"
                if _quota_or_bad_key(e.code, msg): switch = True; break
                if e.code in (429, 500, 502, 503):
                    time.sleep(3 * (attempt + 1)); continue
                raise RuntimeError(last)
            except urllib.error.URLError as e:
                last = f"URLError: {e.reason}"; time.sleep(3 * (attempt + 1))
        if not switch: raise RuntimeError(last)
        print(f"কী #{_idx + 1}-এর কোটা শেষ/অচল ({last[:80]}) — পরের কী-তে যাচ্ছি", flush=True)
        _idx += 1
    raise RuntimeError(f"সব ElevenLabs কী-র কোটা শেষ বা অচল। শেষ ত্রুটি: {last}")


def mp3_to_wav(mp3_bytes, wav_path):
    tmp = wav_path + ".mp3"
    open(tmp, "wb").write(mp3_bytes)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-ar", "44100", "-ac", "1",
                    "-c:a", "pcm_s16le", "-map_metadata", "-1", "-bitexact", wav_path], check=True)
    os.remove(tmp)
    w = wave.open(wav_path)
    return w.getnframes() / w.getframerate()


def main():
    if len(sys.argv) < 3:
        sys.exit("ব্যবহার: elevenlabs_tts.py <scenes.json> <out_dir> [voice_id] [model] [speed]")
    scenes_path, out_dir = sys.argv[1], sys.argv[2]
    voice_id = sys.argv[3] if len(sys.argv) > 3 else ""
    model = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] else "eleven_v3"
    speed = float(sys.argv[5]) if len(sys.argv) > 5 and sys.argv[5] else 1.0
    key = load_keys()
    if not key: sys.exit("কোনো ElevenLabs কী সিক্রেট পাওয়া যায়নি")
    print(f"ElevenLabs কী: {len(key)}টি", flush=True)
    if not voice_id: sys.exit("voice_id দিতে হবে")
    scenes = json.load(open(scenes_path, encoding="utf-8"))
    if isinstance(scenes, dict):
        scenes = ([scenes["intro"]] if scenes.get("intro") else []) + scenes["scenes"]
    os.makedirs(out_dir, exist_ok=True)
    manifest = []
    for s in scenes:
        sid, text = s["id"], (s.get("speak") or s["text"]).strip()
        dur = mp3_to_wav(synth_mp3(story_style(text), voice_id, model, float(s.get("speed") or speed), key), os.path.join(out_dir, f"{sid}.wav"))
        manifest.append({"id": sid, "file": f"{sid}.wav", "seconds": round(dur, 3), "chars": len(text)})
        print(f"{sid}: {dur:.2f}s ({len(text)} অক্ষর)")
    json.dump(manifest, open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"মোট {len(manifest)} টি দৃশ্য, {sum(m['seconds'] for m in manifest):.1f} সেকেন্ড")


if __name__ == "__main__":
    main()
