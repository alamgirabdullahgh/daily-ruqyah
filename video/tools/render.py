#!/usr/bin/env python3
"""অধ্যায়ের ভিডিও: ইউটিউব লং (১৯২০×১০৮০) + রিলস (১০৮০×১৯২০) + থাম্বনেইল।
ব্যবহার: python3 video/tools/render.py <chNNN.json> <অডিও-ফোল্ডার (manifest.json সহ)> <আউটপুট-ফোল্ডার> [--only long|reels] [--scale 0.5]
অডিও-ফোল্ডারে প্রতিটি দৃশ্যের <id>.wav ও manifest.json (cartesia_tts.py-র আউটপুট) থাকতে হবে।
দৃশ্য কোডে আঁকা (আবহ-দৃশ্য: ভোর/রাত/সাগর/জান্নাত/আগুন), সাবটাইটেলে আয়াত নম্বরসহ লেখা, কণ্ঠ শুধু বাংলা।
"""
import json, math, os, random, re, subprocess, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes import Director
from plates import PlateDirector
PLATES = os.environ.get("PLATE_DIR", "")

FPS, PAD = 24, 0.45
FONT = os.environ.get("BN_FONT", "/home/claude/work/NotoBn.ttf")
FONT_LAT = os.environ.get("LAT_FONT", "/home/claude/work/NotoLat.ttf")
BNR = lambda c: "\u0980" <= c <= "\u09ff" or c in "\u200c\u200d\u0964\u0965"

def mkfont(sz, path, w=650):
    f = ImageFont.truetype(path, int(sz))
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f

def lerp(a, b, t): return a + (b - a) * t
def ease(t): return t * t * (3 - 2 * t)
def mix(c1, c2, t): return tuple(int(lerp(c1[i], c2[i], t)) for i in range(3))

# ---------- সাবটাইটেল ----------
class Sub:
    def __init__(self, W, H, portrait):
        self.W, self.H, self.portrait = W, H, portrait
        sz = W * (0.058 if portrait else 0.026)
        self.fb, self.fl = mkfont(sz, FONT), mkfont(sz, FONT_LAT)
        self.sz = sz
    def runs(self, text):
        out = []
        for ch in text:
            k = BNR(ch) or (ch == " " and out and out[-1][0])
            if out and out[-1][0] == k: out[-1][1] += ch
            else: out.append([k, ch])
        return out
    def width(self, d, text): return sum(d.textlength(r, font=self.fb if k else self.fl) for k, r in self.runs(text))
    def draw(self, d, x, y, text, fill):
        for k, r in self.runs(text):
            f = self.fb if k else self.fl
            d.text((x, y), r, font=f, fill=fill); x += d.textlength(r, font=f)
    def wrap(self, d, text, maxw):
        lines, cur = [], ""
        for w in text.split(" "):
            c = (cur + " " + w).strip()
            if cur and self.width(d, c) > maxw: lines.append(cur); cur = w
            else: cur = c
        if cur: lines.append(cur)
        return lines
    def card(self, text, title=False):
        W, H = self.W, self.H
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        maxw = W * (0.84 if self.portrait else 0.72)
        lh = self.sz * 1.45
        lines = self.wrap(d, text, maxw)
        bh = lh * len(lines) + self.sz * 0.9
        if title:
            y0 = H * 0.30 if not self.portrait else H * 0.34
        else:
            y0 = H * 0.70 if not self.portrait else H * 0.62
            y0 = min(y0, H - bh - H * (0.05 if not self.portrait else 0.16))
        bw = max(self.width(d, l) for l in lines) + self.sz * 1.6
        x0 = (W - bw) / 2
        d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], self.sz * 0.5, fill=(0, 0, 0, 150))
        for i, l in enumerate(lines):
            self.draw(d, (W - self.width(d, l)) / 2, y0 + self.sz * 0.45 + i * lh, l, (255, 247, 228, 255) if not title else (255, 214, 120, 255))
        box = (int(x0) - 4, int(y0) - 4, int(x0 + bw) + 4, int(y0 + bh) + 4)
        return ov.crop(box), box

def paste_alpha(img, card, box, a):
    if a < 1:
        r, g, b, al = card.split(); card = Image.merge("RGBA", (r, g, b, al.point(lambda v: int(v * a))))
    base = img.crop(box).convert("RGBA"); base.alpha_composite(card); img.paste(base.convert("RGB"), box[:2])

def sentences(text, dur):
    """দৃশ্যের লেখাকে বাক্যে ভাগ; অক্ষর-সংখ্যার অনুপাতে সময় (আনুমানিক মিল)"""
    parts = [p.strip() for p in re.findall(r"[^।?!]+[।?!]*", text) if p.strip()] or [text]
    w = [len(re.sub(r"\([^)]*\)", "", p)) + 1 for p in parts]
    return [(p, dur * x / sum(w), False) for p, x in zip(parts, w)]

# ---------- অডিও ----------
def wav_dur(p): return (os.path.getsize(p) - 44) / (44100 * 2)

def build_audio(items, aud_dir, tmp, tag):
    """items: [(id, দৈর্ঘ্য)] → একটি wav; প্রতিটি দৃশ্যের শেষে PAD বিরতি"""
    parts = []
    for sid, dur in items:
        p = os.path.join(tmp, f"{tag}_{sid}.wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(aud_dir, f"{sid}.wav"), "-af", "apad",
                        "-t", f"{dur:.3f}", "-ar", "44100", "-ac", "1", p], check=True)
        parts.append(p)
    lst = os.path.join(tmp, f"{tag}.txt"); open(lst, "w").write("".join(f"file '{os.path.abspath(p)}'\n" for p in parts))
    out = os.path.join(tmp, f"{tag}.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out], check=True)
    return out

def encode(W, H, cards, audio, out, canvas, sub, extra=None, thumb=None, portrait=False):
    """cards: [(text, dur, is_title)] ; extra(frame_img, k_global, total) → ছবি পরিবর্তনের সুযোগ"""
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                           "-i", "-", "-i", audio, "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", out], stdin=subprocess.PIPE)
    total_frames = sum(int(round(d * FPS)) for _, d, _ in cards)
    g = 0
    director = PlateDirector(W, H, cards, canvas, FPS, PLATES, portrait) if PLATES and os.path.isdir(PLATES) and os.listdir(PLATES) else Director(W, H, cards, canvas, FPS)
    total_frames = sum(int(round(d * FPS)) for _, d, _ in cards)
    for text, dur, is_title in cards:
        n = int(round(dur * FPS)); card, box = sub.card(text, is_title)
        for k in range(n):
            t = g / max(1, total_frames - 1); u = g / FPS
            img = director.at(g)
            paste_alpha(img, card, box, min(1.0, k / 8))
            if extra: img = extra(img, g, total_frames, u)
            fade = min(1.0, g / 12, (total_frames - 1 - g) / 12)
            if fade < 1: img = Image.blend(Image.new("RGB", (W, H)), img, max(0.0, fade))
            if thumb and g == thumb[0]: img.save(thumb[1], quality=92)
            ff.stdin.write(img.tobytes()); g += 1
    ff.stdin.close(); ff.wait()

def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    opt = {sys.argv[i]: (sys.argv[i + 1] if i + 1 < len(sys.argv) else "") for i, x in enumerate(sys.argv) if x.startswith("--")}
    ch_path, aud_dir, out_dir = a[0], a[1], a[2]
    only = opt.get("--only", ""); scale = float(opt.get("--scale", "1"))
    ch = json.load(open(ch_path, encoding="utf-8")); n = ch["n"]
    man = {m["id"]: m["seconds"] for m in json.load(open(os.path.join(aud_dir, "manifest.json")))}
    os.makedirs(out_dir, exist_ok=True); tmp = os.path.join(out_dir, "_tmp"); os.makedirs(tmp, exist_ok=True)
    from_bn = lambda k: "".join("০১২৩৪৫৬৭৮৯"[int(c)] for c in str(k))
    sc = {s["id"]: s for s in ch["scenes"]}
    intro = ch.get("intro"); has_intro = bool(intro) and intro["id"] in man
    name = ch.get("name", f"ch{n:03d}")

    # ---- লং ভিডিও ১৯২০×১০৮০ ----
    if only in ("", "long"):
        W, H = int(1920 * scale), int(1080 * scale)
        canvas, sub = n, Sub(W, H, False)
        cards, items = [], []
        if has_intro:
            cards.append((f"ঘটনা {from_bn(n)}: {ch['title']}", man[intro["id"]] + 1.0, True)); items.append((intro["id"], man[intro["id"]] + 1.0))
        for s in ch["scenes"]:
            d = man[s["id"]] + PAD; cards += sentences(s["text"], d); items.append((s["id"], d))
        audio = build_audio(items, aud_dir, tmp, "long")
        out = os.path.join(out_dir, f"{name}.mp4")
        encode(W, H, cards, audio, out, canvas, sub, thumb=(int(0.4 * FPS), os.path.join(out_dir, f"{name}_thumb.jpg")))
        secs = sum(c[1] for c in cards)
        json.dump({"name": name, "ch": n, "part": ch.get("part", 1), "parts": ch.get("parts", 1), "title": ch["title"], "seconds": round(secs, 2)},
                  open(os.path.join(out_dir, f"{name}.meta.json"), "w", encoding="utf-8"), ensure_ascii=False)
        print("✅ লং:", out, f"{secs:.0f}s")

    # ---- রিলস ১০৮০×১৯২০ ----
    if only in ("", "reels"):
        W, H = int(1080 * scale), int(1920 * scale)
        for ri, ids in enumerate(ch.get("reels", []), 1):
            canvas, sub = n * 10 + ri, Sub(W, H, True)
            cards = [c for i in ids for c in sentences(sc[i]["text"], man[i] + PAD)]; items = [(i, man[i] + PAD) for i in ids]
            audio = build_audio(items, aud_dir, tmp, f"reel{ri}")
            head = mkfont(W * 0.05, FONT); headl = mkfont(W * 0.05, FONT_LAT)
            top = f"কুরআনের ঘটনা · {from_bn(n)}"; ttl = ch["title"]
            def extra(img, g, tot, u, top=top, ttl=ttl):
                d = ImageDraw.Draw(img)
                s2 = Sub(W, H, True); s2.fb = s2.fl = head; s2.fb = head; s2.fl = headl
                w1 = s2.width(d, top); s2.draw(d, (W - w1) / 2, H * 0.09, top, (255, 214, 120))
                w2 = s2.width(d, ttl); s2.draw(d, (W - w2) / 2, H * 0.09 + W * 0.075, ttl, (255, 255, 255))
                if g > tot - FPS * 2.2:
                    end = "পুরো ঘটনা দেখুন — চ্যানেলে"; w3 = s2.width(d, end); s2.draw(d, (W - w3) / 2, H * 0.90, end, (255, 214, 120))
                return img
            out = os.path.join(out_dir, f"{name}_reel{ri}.mp4")
            encode(W, H, cards, audio, out, canvas, sub, extra=extra, portrait=True)
            print("✅ রিলস:", out, f"{sum(c[1] for c in cards):.0f}s")

if __name__ == "__main__":
    main()
