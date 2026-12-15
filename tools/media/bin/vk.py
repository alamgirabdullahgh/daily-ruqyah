#!/usr/bin/env python3
"""vidkit: অফলাইন ভিডিও এডিট টুলকিট (ffmpeg + numpy + onnxruntime)।
সাবকমান্ড: setup prep asr matte light bgswap cards fx sfx mix render run save
প্রতিটির জন্য আলাদা র‍্যাপার আছে: vid-prep, vid-asr, vid-matte, vid-light, ... (এই ফোল্ডারে)।
কনফিগ: একটি JSON (নমুনা: tools/media/bin/example-job.json)। সব ধাপ ফাইল-ভিত্তিক ও resume-যোগ্য।
কোনো টোকেন/পাসওয়ার্ড ফাইলে লেখা হয় না; GH_TOKEN শুধু পরিবেশ-চলক থেকে নেওয়া হয়।
"""
import sys, os, json, subprocess, math, time, shutil, tempfile, re
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get("VIDKIT_CACHE", os.path.expanduser("~/.cache/vidkit"))
FPS = 30


def sh(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


def probe(path):
    o = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                                 "stream=width,height", "-show_entries", "format=duration", "-of", "json", path])
    j = json.loads(o)
    return j["streams"][0]["width"], j["streams"][0]["height"], float(j["format"]["duration"])


def load_cfg(p):
    cfg = json.load(open(p, encoding="utf-8"))
    base = os.path.dirname(os.path.abspath(p))
    cfg["_base"] = base
    for k in ("src", "subs", "work"):
        if k in cfg and not os.path.isabs(cfg[k]):
            cfg[k] = os.path.join(base, cfg[k])
    cfg.setdefault("work", os.path.join(base, "work"))
    os.makedirs(cfg["work"], exist_ok=True)
    return cfg


def out_size(cfg):
    """মাপ = মূল ভিডিওর মাপ-অনুপাত (নিয়ম); মালিক বললে cfg.size = [w,h]।"""
    if cfg.get("size"):
        return tuple(cfg["size"])
    w, h, _ = probe(cfg["src"])
    r = w / h
    if r < 0.8:
        return (1080, 1920)
    if r > 1.25:
        return (1920, 1080)
    return (1080, 1080)


# ---------------------------------------------------------------- setup
def cmd_setup(a):
    """পিপ প্যাকেজ + মডেল নামায় (একবার, নেট লাগে)।"""
    sh([sys.executable, "-m", "pip", "install", "-q", "--break-system-packages",
        "numpy", "opencv-python-headless", "pillow", "onnxruntime", "sherpa-onnx", "soundfile", "scipy"])
    os.makedirs(CACHE, exist_ok=True)
    rvm = os.path.join(CACHE, "rvm.onnx")
    if not os.path.exists(rvm):
        sh(["curl", "-sL", "-o", rvm,
            "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_mobilenetv3_fp32.onnx"])
    wd = os.path.join(CACHE, "whisper-turbo")
    if not os.path.exists(os.path.join(wd, "turbo-encoder.int8.onnx")):
        tb = os.path.join(CACHE, "w.tar.bz2")
        sh(["curl", "-sL", "-o", tb,
            "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-turbo.tar.bz2"])
        sh(["tar", "xjf", tb, "-C", CACHE, "--wildcards", "*turbo-encoder.int8.onnx", "*turbo-decoder.int8.onnx",
            "*turbo-tokens.txt"])
        sh(["bash", "-c", f"mv {CACHE}/sherpa-onnx-whisper-turbo {wd}; rm -f {tb}"])
    print("setup ok:", CACHE)


# ---------------------------------------------------------------- prep / audio
def prep_vf(w, h, g=None):
    g = g or {}
    return (f"fps={FPS},scale={w}:{h}:flags=lanczos:force_original_aspect_ratio=increase,crop={w}:{h},setsar=1,"
            f"hqdn3d={g.get('denoise', 1.5)}:{g.get('denoise', 1.5)}:3:3,"
            f"eq=contrast={g.get('contrast', 1.06)}:saturation={g.get('sat', 1.08)}:brightness={g.get('bright', -0.01)},"
            f"colorbalance=rh={g.get('warm', 0.04)}:bh={-g.get('warm', 0.04)}:rs=-0.02:bs=0.03,"
            f"unsharp=5:5:{g.get('sharp', 0.6)}")


def cmd_prep(a):
    """vid-prep in.mp4 out.mp4 [w h] : মাপ + রঙ + শার্প + অডিও পরিষ্কার (একসাথে)।"""
    src, out = a[0], a[1]
    w, h = (int(a[2]), int(a[3])) if len(a) >= 4 else out_size({"src": src})
    sh(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf", prep_vf(w, h), "-af", AUDIO_CLEAN,
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", out])
    print("prep ->", out, w, h)


AUDIO_CLEAN = ("highpass=f=70,afftdn=nf=-28,equalizer=f=3000:t=q:w=1.2:g=2,"
               "acompressor=threshold=-21dB:ratio=3:attack=6:release=90,loudnorm=I=-16:TP=-1.5:LRA=9")


# ---------------------------------------------------------------- asr
def cmd_asr(a):
    """vid-asr cfg.json : subs.raw.json (বাংলা Whisper, সীমাবদ্ধ নির্ভুলতা — হাতে মিলিয়ে subs.json করো)।"""
    cfg = load_cfg(a[0])
    import sherpa_onnx, soundfile as sf
    wav = os.path.join(cfg["work"], "a16k.wav")
    if not os.path.exists(wav):
        sh(["ffmpeg", "-v", "error", "-y", "-i", cfg["src"], "-vn", "-ac", "1", "-ar", "16000", wav])
    raw = os.path.join(cfg["work"], "subs.raw.json")
    done = json.load(open(raw, encoding="utf-8")) if os.path.exists(raw) else []
    # নীরবতা থেকে বাক্যাংশ ভাগ
    p = subprocess.run(["ffmpeg", "-i", wav, "-af", "silencedetect=noise=-30dB:d=0.14", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    ss = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", p)]
    se = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", p)]
    _, _, dur = probe(cfg["src"])
    segs, cur = [], 0.0
    for s, e in zip(ss, se):
        if s - cur > 0.25:
            segs.append([cur, s])
        cur = e
    if dur - cur > 0.25:
        segs.append([cur, dur])
    # খুব ছোট জুড়ি, খুব লম্বা ভাঙি
    merged = []
    for s, e in segs:
        if merged and (e - merged[-1][0]) <= 4.2 and (s - merged[-1][1]) < 0.6:
            merged[-1][1] = e
        else:
            merged.append([s, e])
    d = os.path.join(CACHE, "whisper-turbo") + "/turbo-"
    r = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d + "encoder.int8.onnx", decoder=d + "decoder.int8.onnx",
                                                   tokens=d + "tokens.txt", language="bn", num_threads=1,
                                                   tail_paddings=800)
    x, sr = sf.read(wav, dtype="float32")
    t0, budget = time.time(), float(cfg.get("budget", 230))
    for i, (s, e) in enumerate(merged):
        if i < len(done):
            continue
        if time.time() - t0 > budget:
            print("budget শেষ; আবার চালাও (resume)")
            json.dump(done, open(raw, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            return 3
        st = r.create_stream()
        st.set_option("max_tokens_per_second", "60")
        st.accept_waveform(sr, x[int(s * sr):int(e * sr)])
        r.decode_stream(st)
        done.append({"s": round(s, 2), "e": round(e, 2), "text": st.result.text.strip()})
        print(done[-1], flush=True)
    json.dump(done, open(raw, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("asr সম্পূর্ণ:", raw, len(done), "টি অংশ")
    return 0


# ---------------------------------------------------------------- matte
def matte_chunk(src, model, a, d, out, size):
    import onnxruntime as ort
    W, H = size
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", str(a), "-i", src, "-t", str(d), "-vf", f"fps={FPS}",
                            "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}",
                            "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
                            "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    s = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
    rec = [np.zeros((1, 1, 1, 1), np.float32)] * 4
    ratio = np.array([0.5], np.float32)
    while True:
        raw = dec.stdout.read(W * H * 3)
        if len(raw) < W * H * 3:
            break
        x = np.frombuffer(raw, np.uint8).reshape(H, W, 3).transpose(2, 0, 1)[None].astype(np.float32) / 255
        o = s.run(None, {"src": x, "r1i": rec[0], "r2i": rec[1], "r3i": rec[2], "r4i": rec[3], "downsample_ratio": ratio})
        rec = o[2:]
        enc.stdin.write((o[1][0, 0] * 255).astype(np.uint8).tobytes())
    enc.stdin.close()
    enc.wait()
    dec.kill()


def chunks(total, n):
    k = int(math.ceil(total / n))
    return [(i * n, min(n, total - i * n)) for i in range(k)]


def cmd_matte(a):
    """vid-matte cfg.json : বক্তার মাস্ক (RobustVideoMatting), ভাগে ভাগে, resume-যোগ্য। আউটপুট work/matte/mNNN.mp4"""
    cfg = load_cfg(a[0])
    w, h, dur = probe(cfg["src"])
    md = os.path.join(cfg["work"], "matte")
    os.makedirs(md, exist_ok=True)
    dur = float(cfg.get("duration", dur))
    t0, budget = time.time(), float(cfg.get("budget", 230))
    for i, (s, d) in enumerate(chunks(dur, float(cfg.get("matte_chunk", 25)))):
        out = os.path.join(md, f"m{i:03d}.mp4")
        if os.path.exists(out):
            continue
        if time.time() - t0 > budget:
            print("budget শেষ; আবার চালাও")
            return 3
        matte_chunk(cfg["src"], os.path.join(CACHE, "rvm.onnx"), s, d, out + ".part.mp4", (w, h))
        os.rename(out + ".part.mp4", out)
        print("matte", i, f"{s}+{d}", f"{time.time() - t0:.0f}s", flush=True)
        hook_save(cfg, [out])
    print("matte সম্পূর্ণ")
    return 0


# ---------------------------------------------------------------- sfx
def sfx_events(cfg):
    """কার্ড/সেকশন থেকে সাউন্ড-ইভেন্ট: (সময়, ধরন)।"""
    ev = [(0.05, "hit")]
    for c in cfg.get("cards", []):
        s, e, kind = c[0], c[1], c[2]
        if kind == "sec":
            ev += [(max(s - 0.12, 0), "whoosh"), (s + 0.02, "boom")]
        else:
            ev.append((s + 0.05, "pop"))
    for it in cfg.get("inserts", []):
        ev += [(max(it[0] - 0.1, 0), "whoosh"), (it[0] + 0.12, "pop")]
    if cfg.get("end_card"):
        ev += [(cfg["end_card"]["start"] - 0.1, "whoosh"), (cfg["end_card"]["start"], "hit")]
    return ev


def cmd_sfx(a):
    """vid-sfx cfg.json : পরিমিত সাউন্ড ইফেক্ট (নিজে সংশ্লেষণ, কোনো সুর নয়) -> work/sfx.wav"""
    import soundfile as sf
    cfg = load_cfg(a[0])
    sr = 48000
    dur = float(cfg.get("duration", probe(cfg["src"])[2]))
    buf = np.zeros(int(dur * sr) + sr, np.float32)
    rng = np.random.default_rng(7)

    def env(n, atk, dec):
        t = np.arange(n) / sr
        return np.minimum(t / atk, 1) * np.exp(-t / dec)

    def lp(x, k):
        c = np.cumsum(np.insert(x, 0, 0))
        return (c[k:] - c[:-k]) / k

    def whoosh():
        n = int(0.55 * sr)
        x = rng.standard_normal(n).astype(np.float32)
        t = np.linspace(0, 1, n)
        y = np.zeros(n, np.float32)
        for k, wgt in ((6, 1), (24, 0.8), (90, 0.5)):  # সুইপ-এর মতো: ফ্রিকোয়েন্সি নেমে আসে
            seg = lp(x, k)
            seg = np.pad(seg, (0, n - len(seg)))
            y += seg * wgt * np.clip(1 - np.abs(t - (0.25 + 0.5 * (k / 90))) * 3, 0, 1)
        y *= np.sin(np.pi * t) ** 1.5
        return y / (np.abs(y).max() + 1e-6) * 0.5

    def pop():
        n = int(0.14 * sr)
        t = np.arange(n) / sr
        return (np.sin(2 * np.pi * (520 - 1500 * t) * t) * env(n, 0.002, 0.03)).astype(np.float32) * 0.45

    def boom():
        n = int(0.6 * sr)
        t = np.arange(n) / sr
        return (np.sin(2 * np.pi * (70 - 35 * t) * t) * env(n, 0.003, 0.16)).astype(np.float32) * 0.55

    def hit():
        n = int(0.9 * sr)
        t = np.arange(n) / sr
        y = np.sin(2 * np.pi * (55 - 22 * t) * t) * env(n, 0.002, 0.25) * 0.7
        noise = lp(rng.standard_normal(n + 40).astype(np.float32), 40)[:n] * env(n, 0.001, 0.05) * 3
        return (y + noise).astype(np.float32) * 0.6

    gen = {"whoosh": whoosh, "pop": pop, "boom": boom, "hit": hit}
    gain = cfg.get("sfx_gain", 1.0)
    for t, k in sfx_events(cfg):
        y = gen[k]() * gain
        i = int(t * sr)
        buf[i:i + len(y)] += y[:len(buf) - i]
    buf = np.tanh(buf * 1.2)
    out = os.path.join(cfg["work"], "sfx.wav")
    sf.write(out, buf[:int(dur * sr)], sr)
    print("sfx ->", out, len(sfx_events(cfg)), "ইভেন্ট")
    return 0


# ---------------------------------------------------------------- mix + concat
def cmd_mix(a):
    """vid-mix cfg.json : রেন্ডার-করা ভাগ জোড়া + পরিষ্কার অডিও + SFX -> out"""
    cfg = load_cfg(a[0])
    dur = float(cfg.get("duration", probe(cfg["src"])[2]))
    cd = os.path.join(cfg["work"], "chunks")
    parts = sorted(f for f in os.listdir(cd) if f.endswith(".mp4") and ".part" not in f)
    lst = os.path.join(cfg["work"], "list.txt")
    open(lst, "w").write("".join(f"file '{os.path.join(cd, p)}'\n" for p in parts))
    sfx = os.path.join(cfg["work"], "sfx.wav")
    ins = ["-f", "concat", "-safe", "0", "-i", lst, "-i", cfg["src"]]
    fade = f"afade=t=in:d=0.2,afade=t=out:st={dur - 0.8}:d=0.8"
    if os.path.exists(sfx):
        ins += ["-i", sfx]
        fc = (f"[1:a]atrim=0:{dur},asetpts=N/SR/TB,{AUDIO_CLEAN}[v];[2:a]volume={cfg.get('sfx_mix', 0.5)}[s];"
              f"[v][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95,apad=whole_dur={dur},{fade}[a]")
    else:
        fc = f"[1:a]atrim=0:{dur},asetpts=N/SR/TB,{AUDIO_CLEAN},apad=whole_dur={dur},{fade}[a]"
    out = cfg.get("out") or os.path.join(cfg["work"], "final.mp4")
    sh(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-c:v", "copy",
        "-c:a", "aac", "-b:a", "160k", "-t", str(dur), "-movflags", "+faststart", out])
    print("mix ->", out, f"{os.path.getsize(out) / 1e6:.1f}MB")
    return 0


# ---------------------------------------------------------------- cut (ট্রান্সক্রিপ্ট দেখে কাটা)
def cmd_cut(a):
    """vid-cut cfg.json out.mp4 [gap=0.4] [pad=0.10] : subs.json (বা work/subs.raw.json)-এর সময় দেখে নীরবতা কাটে।
    ভিডিও 'দেখা' লাগে না — শুধু টেক্সট-সময়। নতুন সময়ে মানচিত্র: out.mp4 + .subs.json"""
    cfg = load_cfg(a[0])
    out = a[1]
    gap = float(a[2]) if len(a) > 2 else 0.4
    pad = float(a[3]) if len(a) > 3 else 0.10
    sp = cfg.get("subs") if cfg.get("subs") and os.path.exists(cfg["subs"]) else os.path.join(cfg["work"], "subs.raw.json")
    segs = json.load(open(sp, encoding="utf-8"))
    _, _, dur = probe(cfg["src"])
    keep = []
    for g in segs:
        s, e = max(g["s"] - pad, 0), min(g["e"] + pad, dur)
        if keep and s - keep[-1][1] <= gap:
            keep[-1][1] = e
        else:
            keep.append([s, e])
    fc, ins = [], ""
    for i, (s, e) in enumerate(keep):
        fc.append(f"[0:v]trim={s:.3f}:{e:.3f},setpts=PTS-STARTPTS[v{i}];[0:a]atrim={s:.3f}:{e:.3f},asetpts=PTS-STARTPTS[a{i}]")
        ins += f"[v{i}][a{i}]"
    fc.append(f"{ins}concat=n={len(keep)}:v=1:a=1[v][a]")
    sh(["ffmpeg", "-v", "error", "-y", "-i", cfg["src"], "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", out])
    # নতুন সময়ে সাবটাইটেল
    off, rng, newsegs = 0.0, iter(keep), []
    for s, e in keep:
        for g in segs:
            if g["s"] >= s - 1e-6 and g["e"] <= e + 1e-6:
                newsegs.append({**g, "s": round(g["s"] - s + off, 2), "e": round(g["e"] - s + off, 2)})
        off += e - s
    json.dump(newsegs, open(out + ".subs.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"cut: {dur:.1f}s -> {off:.1f}s, {len(keep)} টুকরো, {len(segs)} অংশ")
    return 0


# ---------------------------------------------------------------- save (GitHub)
def hook_save(cfg, files):
    """cfg.save = {repo, branch, dir}; GH_TOKEN থাকলে ফাইল জমা। টোকেন কোথাও লেখা হয় না।"""
    sv = cfg.get("save")
    tok = os.environ.get("GH_TOKEN")
    if not sv or not tok:
        return
    try:
        save_files(sv["repo"], sv["branch"], sv["dir"], files, tok)
    except Exception as e:
        print("save ব্যর্থ:", str(e).replace(tok, "***")[:300])


def save_files(repo, branch, d, files, tok):
    url = f"https://x-access-token:{tok}@github.com/{repo}.git"
    w = tempfile.mkdtemp()
    try:
        def g(*c):
            r = subprocess.run(["git", "-C", w, *c], capture_output=True, text=True)
            if r.returncode:
                raise RuntimeError((r.stderr or r.stdout).replace(tok, "***"))
            return r.stdout
        subprocess.run(["git", "clone", "-q", "--depth", "1", "-b", branch, url, w + "/r"], check=True,
                       capture_output=True)
        w = w + "/r"
        g("remote", "set-url", "origin", f"https://github.com/{repo}.git")
        os.makedirs(os.path.join(w, d), exist_ok=True)
        for f in files:
            sub = os.path.dirname(os.path.relpath(f, os.path.dirname(files[0]))) if False else ""
            shutil.copy(f, os.path.join(w, d, os.path.basename(f)))
        g("add", "-A")
        if g("status", "--porcelain").strip():
            g("-c", "user.name=vidkit", "-c", "user.email=vidkit@local", "commit", "-qm", f"vidkit: {os.path.basename(files[0])}")
            r = subprocess.run(["git", "-C", w, "push", "-q", url, f"HEAD:{branch}"], capture_output=True, text=True)
            if r.returncode:
                raise RuntimeError(r.stderr.replace(tok, "***"))
            print("জমা:", [os.path.basename(f) for f in files])
    finally:
        shutil.rmtree(os.path.dirname(w) if w.endswith("/r") else w, ignore_errors=True)


def cmd_save(a):
    """vid-save repo branch dir file... (GH_TOKEN পরিবেশ-চলকে)"""
    save_files(a[0], a[1], a[2], a[3:], os.environ["GH_TOKEN"])
    return 0


# ---------------------------------------------------------------- run (orchestrator)
def cmd_run(a):
    """vid-run cfg.json : পুরো পাইপলাইন, ধাপে ধাপে, resume-যোগ্য। ৩ = আবার চালাও।"""
    from vk_render import cmd_render
    cfg = load_cfg(a[0])
    wk = cfg["work"]
    p = a[0]
    if cfg.get("subs") and not os.path.exists(cfg["subs"]) and cfg.get("require_subs", False):
        print("⛔ subs.json নেই: vid-asr চালিয়ে subs.raw.json থেকে হাতে ঠিক করে subs.json বানাও")
        return 2
    steps = [("matte", cmd_matte)] if cfg.get("matte", True) else []
    steps += [("sfx", cmd_sfx), ("render", cmd_render), ("mix", cmd_mix)]
    for name, fn in steps:
        r = fn([p])
        print(f"--- {name} -> {r}")
        if r == 3:
            return 3
    return 0


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    c, a = sys.argv[1], sys.argv[2:]
    if c in ("render", "light", "bgswap", "cards", "fx"):
        from vk_render import cmd_render
        return cmd_render(a, only=None if c == "render" else c)
    fn = globals().get("cmd_" + c)
    if not fn:
        print("অজানা কমান্ড:", c)
        return 1
    return fn(a) or 0


if __name__ == "__main__":
    sys.exit(main())
