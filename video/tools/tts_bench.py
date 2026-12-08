"""Indic Parler-TTS বাংলা পরীক্ষা (সিপিইউ): গতি মাপে (RTF = সময় ÷ অডিওর দৈর্ঘ্য) ও নমুনা বানায়।"""
import sys, time, os, torch, soundfile as sf
from parler_tts import ParlerTTSForConditionalGeneration
from transformers import AutoTokenizer
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
torch.set_num_threads(os.cpu_count() or 2)
t0 = time.time()
M = os.environ.get("TTS_MODEL", "Tanmoyshome/bn-parler-tts")
model = ParlerTTSForConditionalGeneration.from_pretrained(M)
tok = AutoTokenizer.from_pretrained(M)
dtok = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
load = time.time() - t0
text = "সূরা ফীলের ঘটনা। মক্কার ভোরে কাবার সামনে দাঁড়িয়ে ছিল আবরাহার বিশাল হাতির বাহিনী। তখনই আকাশ ভরে উঠল আবাবিল পাখির ঝাঁকে।"
rows = [f"- মডেল লোড: {load:.0f} সেকেন্ড, সিপিইউ থ্রেড: {os.cpu_count()}"]
for spk in ["male", "male2", "female"]:
    gen = "female" if spk == "female" else "male"
    pace = "slow" if spk == "male2" else "moderate"
    desc = (f"A Bengali {gen} speaker speaks at a {pace} pace with a calm, warm, expressive storyteller tone and natural pauses. "
            "The recording is very clear with no background noise.")
    di = dtok(desc, return_tensors="pt"); pi = tok(text, return_tensors="pt")
    s = time.time()
    with torch.no_grad():
        g = model.generate(input_ids=di.input_ids, attention_mask=di.attention_mask,
                           prompt_input_ids=pi.input_ids, prompt_attention_mask=pi.attention_mask)
    el = time.time() - s
    a = g.cpu().numpy().squeeze(); dur = len(a) / model.config.sampling_rate
    sf.write(f"{out}/bn_{spk}.wav", a, model.config.sampling_rate)
    rows.append(f"- {spk}: অডিও {dur:.1f}s, বানাতে {el:.0f}s, RTF {el/dur:.1f} (১ ঘণ্টা অডিওতে ≈ {el/dur:.1f} ঘণ্টা)")
open(f"{out}/bench.md", "w", encoding="utf8").write("\n".join(rows) + "\n")
print("\n".join(rows))
