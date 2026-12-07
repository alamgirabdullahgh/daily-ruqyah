#!/usr/bin/env python3
"""বাংলাদেশি/বাংলা পুরুষ কণ্ঠ খোঁজা ও প্রতিটির নমুনা অডিও বানানো (Cartesia)।

ব্যবহার: cartesia_voices.py <out_dir> [max_voices] [model]
আউটপুট: <out_dir>/voices.json, <out_dir>/<নাম>_<id-র-প্রথম-৮>.wav, <out_dir>/README.txt
API কী শুধু CARTESIA_API_KEY পরিবেশ-চলক থেকে; কোথাও ছাপা/লেখা হয় না।
"""
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import wave

BASE = "https://api.cartesia.ai"
VERSION = "2026-08-14"
SAMPLE = ("মক্কার আকাশে তখন ভোরের আলো ফুটছিল। বহু দূর থেকে একটা বিশাল বাহিনী ধীরে ধীরে এগিয়ে আসছিল। "
          "তাদের লক্ষ্য ছিল একটাই, কাবা ঘরকে ধুলোয় মিশিয়ে দেওয়া।")


def headers(key):
    return {"Authorization": "Bearer " + key, "Cartesia-Version": VERSION}


def get_json(url, key):
    req = urllib.request.Request(url, headers=headers(key))
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def list_voices(key, language, gender="masculine"):
    out, cursor = [], None
    for _ in range(10):
        q = [("limit", "100"), ("language", language), ("gender", gender), ("expand[]", "preview_file_url")]
        if cursor:
            q.append(("starting_after", cursor))
        d = get_json(f"{BASE}/voices?" + urllib.parse.urlencode(q), key)
        out += d.get("data", [])
        if not d.get("has_more") or not d.get("next_page"):
            break
        cursor = d["next_page"]
    return out


def synth(voice_id, key, model):
    body = {
        "model_id": model,
        "transcript": SAMPLE,
        "voice": {"id": voice_id},
        "language": "bn",
        "output_format": {"container": "wav", "encoding": "pcm_s16le", "sample_rate": 44100},
    }
    h = headers(key)
    h["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + "/tts/bytes", data=json.dumps(body).encode(), headers=h, method="POST")
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def slug(s):
    return re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-")[:30] or "voice"


def main():
    out_dir = sys.argv[1]
    max_voices = int(sys.argv[2]) if len(sys.argv) > 2 else 8
    model = sys.argv[3] if len(sys.argv) > 3 else "sonic-3.6"
    key = os.environ.get("CARTESIA_API_KEY", "")
    if not key:
        sys.exit("CARTESIA_API_KEY সিক্রেট পাওয়া যায়নি")
    os.makedirs(out_dir, exist_ok=True)

    found = {}
    for lang in ("bn-BD", "bn"):
        try:
            vs = list_voices(key, lang)
        except urllib.error.HTTPError as e:
            print(f"[{lang}] HTTP {e.code}: {e.read().decode(errors='replace')[:200]}")
            continue
        print(f"[{lang}] পুরুষ কণ্ঠ: {len(vs)}")
        for v in vs:
            v["_query"] = lang
            found.setdefault(v["id"], v)

    voices = list(found.values())

    def rank(v):
        acc = v.get("accents") or []
        bd = any(a.get("locale", "").lower() == "bn-bd" for a in acc)
        native = any(a.get("is_native") and a.get("locale", "").lower().startswith("bn") for a in acc)
        return (not (bd and native), not bd, not native, v.get("name", ""))

    voices.sort(key=rank)
    meta = []
    for v in voices:
        meta.append({k: v.get(k) for k in ("id", "name", "tagline", "description", "gender", "accents",
                                            "country", "is_pro", "preview_file_url", "_query")})
    json.dump(meta, open(os.path.join(out_dir, "voices.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)

    lines = [f"মোট কণ্ঠ (বাংলা/বাংলাদেশ, পুরুষ): {len(voices)}", ""]
    for i, v in enumerate(voices, 1):
        acc = ", ".join(f"{a.get('locale')}{'*' if a.get('is_native') else ''}" for a in (v.get("accents") or []))
        lines.append(f"{i}. {v['name']} | id={v['id']} | accents={acc} | {v.get('tagline') or ''}")
        lines.append(f"   {(v.get('description') or '')[:160]}")
    for v in voices[:max_voices]:
        name = f"{slug(v['name'])}_{v['id'][:8]}.wav"
        try:
            data = synth(v["id"], key, model)
            with open(os.path.join(out_dir, name), "wb") as f:
                f.write(data)
            with wave.open(os.path.join(out_dir, name)) as w:
                dur = w.getnframes() / w.getframerate()
            lines.append(f"নমুনা: {name} ({dur:.1f}s)")
        except Exception as e:  # noqa: BLE001
            lines.append(f"নমুনা ব্যর্থ {v['name']}: {str(e)[:120]}")
    open(os.path.join(out_dir, "README.txt"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
