"""Indic Parler-TTS: লাইন বাই লাইন বানায়, প্রতিটির শুরু-শেষের নীরবতা ছেঁটে নির্দিষ্ট বিরতি দিয়ে জোড়ে।
ব্যবহার: python3 tts_lines.py <আউটডির> [লাইন-ফাইল]   (ফাইলে প্রতি লাইনে একটি বাক্য; খালি লাইন = অনুচ্ছেদ-বিরতি)"""
import sys, time, os, re, json, numpy as np, torch, soundfile as sf
from parler_tts import ParlerTTSForConditionalGeneration
from transformers import AutoTokenizer
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
torch.set_num_threads(os.cpu_count() or 2)
SENT_PAUSE, PARA_PAUSE, PAD = 0.25, 0.6, 0.03
DEFAULT = "সূরা ফীলের ঘটনা।\nমক্কার ভোরে কাবার সামনে দাঁড়িয়ে ছিল আবরাহার বিশাল হাতির বাহিনী।\nতখনই আকাশ ভরে উঠল আবাবিল পাখির ঝাঁকে।\n"
raw = open(sys.argv[2], encoding="utf8").read() if len(sys.argv) > 2 else DEFAULT
lines = []
for ln in raw.split("\n"):
    ln = ln.strip()
    lines.append(ln)  # খালি = অনুচ্ছেদ
M = os.environ.get("TTS_MODEL", "Tanmoyshome/bn-parler-tts")
model = ParlerTTSForConditionalGeneration.from_pretrained(M)
tok = AutoTokenizer.from_pretrained(M)
dtok = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
sr = model.config.sampling_rate
def trim(a):
    p = np.abs(a).max()
    if p == 0: return a
    idx = np.where(np.abs(a) > p * 0.01)[0]
    s = max(0, idx[0] - int(PAD * sr)); e = min(len(a), idx[-1] + int(PAD * sr))
    return a[s:e]
rows = []
for spk in ["male", "male2", "female"]:
    gen = "female" if spk == "female" else "male"
    pace = "slow" if spk == "male2" else "moderate"
    desc = (f"A Bengali {gen} speaker speaks at a {pace} pace with a calm, warm, expressive storyteller tone. "
            "The recording is very clear with no background noise.")
    di = dtok(desc, return_tensors="pt")
    parts, timing, t0, prev_text = [], [], time.time(), False
    for ln in lines:
        if not ln:
            if parts: parts.append(np.zeros(int((PARA_PAUSE - SENT_PAUSE) * sr), dtype=np.float32))
            prev_text = False; continue
        if prev_text: parts.append(np.zeros(int(SENT_PAUSE * sr), dtype=np.float32))
        torch.manual_seed(7)
        pi = tok(ln, return_tensors="pt")
        with torch.no_grad():
            g = model.generate(input_ids=di.input_ids, attention_mask=di.attention_mask,
                               prompt_input_ids=pi.input_ids, prompt_attention_mask=pi.attention_mask)
        a = trim(g.cpu().numpy().squeeze().astype(np.float32))
        start = sum(len(x) for x in parts) / sr
        parts.append(a); timing.append({"text": ln, "start": round(start, 2), "dur": round(len(a) / sr, 2)})
        prev_text = True
    audio = np.concatenate(parts); el = time.time() - t0
    sf.write(f"{out}/lines_{spk}.wav", audio, sr)
    json.dump(timing, open(f"{out}/lines_{spk}.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
    rows.append(f"- {spk}: অডিও {len(audio)/sr:.1f}s, বানাতে {el:.0f}s, RTF {el/(len(audio)/sr):.1f}, লাইন {len(timing)}")
open(f"{out}/lines_bench.md", "w", encoding="utf8").write("\n".join(rows) + "\n")
print("\n".join(rows))
