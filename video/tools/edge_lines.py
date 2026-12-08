"""Edge নিউরাল কণ্ঠ (বাংলা): লাইন বাই লাইন, শুরু-শেষ ছাঁটা, নির্দিষ্ট বিরতি। ব্যবহার: edge_lines.py <আউটডির>"""
import sys, os, asyncio, subprocess, time, edge_tts
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
LINES = ["সূরা ফীলের ঘটনা।", "মক্কার ভোরে কাবার সামনে দাঁড়িয়ে ছিল আবরাহার বিশাল হাতির বাহিনী।", "তখনই আকাশ ভরে উঠল আবাবিল পাখির ঝাঁকে।"]
VOICES = {"bd_male": "bn-BD-PradeepNeural", "bd_female": "bn-BD-NabanitaNeural", "in_male": "bn-IN-BashkarNeural", "in_female": "bn-IN-TanishaaNeural"}
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse"
async def one(v, t, p):
    await edge_tts.Communicate(t, v).save(p)
rows = []
for k, v in VOICES.items():
    t0 = time.time(); fs = []
    for i, ln in enumerate(LINES):
        raw = f"{out}/_{k}_{i}.mp3"; wav = f"{out}/_{k}_{i}.wav"
        try: asyncio.run(one(v, ln, raw))
        except Exception as e: rows.append(f"- {k} ({v}): ব্যর্থ {e}"); fs = []; break
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",raw,"-ar","24000","-ac","1","-af",TRIM,wav], check=True); fs.append(wav)
    if not fs: continue
    sil = f"{out}/_sil.wav"
    subprocess.run(["ffmpeg","-y","-loglevel","error","-f","lavfi","-i","anullsrc=r=24000:cl=mono","-t","0.25",sil], check=True)
    lst = f"{out}/_{k}.txt"
    open(lst, "w").write("\n".join(l for i, f in enumerate(fs) for l in ([f"file '{os.path.abspath(sil)}'"] if i else []) + [f"file '{os.path.abspath(f)}'"]))
    subprocess.run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i",lst,"-c","copy",f"{out}/edge_{k}.wav"], check=True)
    rows.append(f"- {k} ({v}): ঠিক আছে, {time.time()-t0:.1f}s")
open(f"{out}/edge_bench.md","w",encoding="utf8").write("\n".join(rows)+"\n"); print("\n".join(rows))
