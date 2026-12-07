#!/usr/bin/env python3
"""অধ্যায়কে রেন্ডার-ইউনিটে ভাগ করে (বড় অধ্যায় একাধিক অংশে), যাতে পরে ইউনিট জুড়ে ৩০–৯০ মিনিটের পর্ব বানানো যায়।
ব্যবহার:
  python3 video/tools/units.py plan <from> <to>        → JSON তালিকা [{"ch":n,"part":k,"parts":P,"name":"ch151p03"}]
  python3 video/tools/units.py make <ch> <part> <out>  → <out>/<name>.json (দৃশ্য-ফাইল; render.py ও cartesia_tts.py-র ইনপুট)
নাম: একটি অংশের অধ্যায় = chNNN; একাধিক অংশ = chNNNpKK।
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prep_chapter as pc

UNIT_CHARS = 7500   # একটি ইউনিটে পড়ার অক্ষর (≈ ১১ অক্ষর/সেকেন্ডে প্রায় ১১ মিনিট)

def load(n):
    raw = open(os.path.join(pc.ROOT, f"novel/prose/{n:03d}.md"), encoding="utf-8").read()
    scenes = [{"id": f"s{i + 1:03d}", "text": pc.clean_common(t), "speak": pc.to_speak(t)} for i, t in enumerate(pc.make_scenes(raw))]
    return [s for s in scenes if s["speak"]]

def split(scenes):
    total = sum(len(s["speak"]) for s in scenes)
    P = max(1, -(-total // UNIT_CHARS))
    if P == 1: return [scenes]
    target, parts, cur, acc = total / P, [], [], 0
    for s in scenes:
        cur.append(s); acc += len(s["speak"])
        if acc >= target and len(parts) < P - 1:
            parts.append(cur); cur, acc = [], 0
    if cur: parts.append(cur)
    return parts

def name_of(n, k, P): return f"ch{n:03d}" if P == 1 else f"ch{n:03d}p{k:02d}"

def plan(a, b):
    out = []
    for n in range(a, b + 1):
        P = len(split(load(n)))
        out += [{"ch": n, "part": k, "parts": P, "name": name_of(n, k, P)} for k in range(1, P + 1)]
    return out

def make(n, k, out_dir):
    title = pc.title_of(n); parts = split(load(n)); P = len(parts)
    sc = parts[k - 1]
    data = {"n": n, "part": k, "parts": P, "name": name_of(n, k, P),
            "title": title, "style": pc.style_of(title, n),
            "intro": {"id": "t00", "text": title, "speak": title} if k == 1 else None,
            "scenes": sc, "reels": pc.pick_reels(sc, max_reels=2 if P == 1 else 1)}
    os.makedirs(out_dir, exist_ok=True)
    p = os.path.join(out_dir, data["name"] + ".json")
    json.dump(data, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    chars = sum(len(s["speak"]) for s in sc)
    print(f"{p}: {title} অংশ {k}/{P} | দৃশ্য {len(sc)} | অক্ষর {chars} (~{chars / 11 / 60:.1f} মিনিট) | রিলস {len(data['reels'])}")

if __name__ == "__main__":
    c = sys.argv[1]
    if c == "plan": print(json.dumps(plan(int(sys.argv[2]), int(sys.argv[3])), ensure_ascii=False))
    elif c == "make": make(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
