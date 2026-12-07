#!/usr/bin/env python3
"""কণ্ঠের স্বাভাবিকতা পরীক্ষা: একই অংশ নানা সেটিংয়ে বানিয়ে নমুনা + সুরের ওঠানামা (পিচ) মাপা।
ব্যবহার: CARTESIA_API_KEY=... python3 video/tools/voice_lab.py <voice_id> <আউট-ফোল্ডার>"""
import json, os, re, sys, wave
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from cartesia_tts import synth

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL = "sonic-3.6"

def brk(t, ms=350): return re.sub(r"([।?])\s+", lambda m: f'{m.group(1)}<break time="{ms}ms"/> ', t)
def soft(t): return t.replace(";", ",")   # সেমিকোলন → কমা: স্বাভাবিক যতি

# (নাম, বর্ণনা, টেক্সট-রূপান্তর, speed, emotion)
VARIANTS = [
    ("A", "আগের মতো (গতি ১.০)", lambda t: t, 1.0, None),
    ("B", "গতি ০.৯", lambda t: t, 0.9, None),
    ("C", "গতি ০.৮ (ধীর গল্পকথক)", lambda t: t, 0.8, None),
    ("D", "গতি ০.৮৫ + যতি-শোধন (; → ,)", soft, 0.85, None),
    ("E", "গতি ০.৮৫ + বাক্যের মাঝে ৩৫০ms বিরতি", lambda t: brk(soft(t)), 0.85, None),
    ("F", "গতি ০.৮৫ + emotion=calm", soft, 0.85, "calm"),
    ("G", "গতি ০.৮৫ + emotion=contemplative", soft, 0.85, "contemplative"),
]

def f0_stats(path):
    w = wave.open(path); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    fl, hop = int(sr * 0.04), int(sr * 0.01)
    f0s, rms = [], []
    for i in range(0, len(x) - fl, hop):
        fr = x[i:i + fl]; e = float(np.sqrt((fr ** 2).mean()))
        rms.append(e)
        if e < 0.02: continue
        fr = fr - fr.mean(); ac = np.correlate(fr, fr, "full")[fl - 1:]
        lo, hi = int(sr / 300), int(sr / 70)
        seg = ac[lo:hi]; k = int(seg.argmax()) + lo
        if ac[0] > 0 and ac[k] / ac[0] > 0.45: f0s.append(sr / k)
    if len(f0s) < 20: return {}
    st = 12 * np.log2(np.array(f0s) / np.median(f0s))
    r = np.array(rms); r = r[r > 0.01]
    return {"pitch_std_st": round(float(st.std()), 2), "pitch_range_st": round(float(np.percentile(st, 95) - np.percentile(st, 5)), 1),
            "median_hz": round(float(np.median(f0s)), 0), "loud_range_db": round(float(20 * np.log10(np.percentile(r, 95) / np.percentile(r, 10))), 1)}

def main():
    voice, out = sys.argv[1], sys.argv[2]; key = os.environ["CARTESIA_API_KEY"]
    os.makedirs(out, exist_ok=True)
    P = json.load(open(os.path.join(ROOT, "video/scripts/voice_lab.json"), encoding="utf-8"))
    rows = []
    for p in P:
        for vid, desc, tf, sp, em in VARIANTS:
            name = f"{p['id']}_{vid}"
            try:
                data = synth(tf(p["text"]), voice, MODEL, sp, key, em)
            except Exception as e:
                rows.append({"file": name, "passage": p["label"], "variant": vid, "desc": desc, "error": str(e)[:150]}); print(name, "ব্যর্থ:", str(e)[:100]); continue
            path = os.path.join(out, name + ".wav"); open(path, "wb").write(data)
            dur = (os.path.getsize(path) - 44) / (44100 * 2)
            row = {"file": name, "passage": p["label"], "variant": vid, "desc": desc, "seconds": round(dur, 2), "chars_per_sec": round(len(p["text"]) / dur, 1)}
            row.update(f0_stats(path)); rows.append(row); print(name, row)
    json.dump(rows, open(os.path.join(out, "results.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    with open(os.path.join(out, "results.md"), "w", encoding="utf-8") as f:
        f.write("| ফাইল | সেটিং | সময় | অক্ষর/সে | সুরের ওঠানামা (semitone σ) | সুরের পরিসর | জোরের পরিসর dB |\n|---|---|---|---|---|---|---|\n")
        for r in rows:
            f.write(f"| {r['file']} | {r['desc']} | {r.get('seconds','-')} | {r.get('chars_per_sec','-')} | {r.get('pitch_std_st', r.get('error','-'))} | {r.get('pitch_range_st','-')} | {r.get('loud_range_db','-')} |\n")

if __name__ == "__main__":
    main()
