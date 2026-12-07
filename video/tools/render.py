#!/usr/bin/env python3
"""অধ্যায়ের ভিডিও: ইউটিউব লং (১৯২০×১০৮০) + রিলস (১০৮০×১৯২০) + থাম্বনেইল।
ব্যবহার: python3 video/tools/render.py <chNNN.json> <অডিও-ফোল্ডার (manifest.json সহ)> <আউটপুট-ফোল্ডার> [--only long|reels] [--scale 0.5]
অডিও-ফোল্ডারে প্রতিটি দৃশ্যের <id>.wav ও manifest.json (cartesia_tts.py-র আউটপুট) থাকতে হবে।
দৃশ্য কোডে আঁকা (আবহ-দৃশ্য: ভোর/রাত/সাগর/জান্নাত/আগুন), সাবটাইটেলে আয়াত নম্বরসহ লেখা, কণ্ঠ শুধু বাংলা।
"""
import json, math, os, random, subprocess, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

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

PAL = {  # (আকাশ-ওপর, আকাশ-নিচ, ঢেউ/পাহাড় রং ১, ২, ৩, সূর্য/চাঁদ)
    "desert":   ((52, 78, 130), (255, 176, 96), (96, 60, 62), (62, 40, 44), (26, 18, 22), (255, 236, 190)),
    "night":    ((6, 10, 32), (40, 52, 110), (30, 38, 80), (20, 26, 58), (10, 12, 30), (235, 240, 255)),
    "sea":      ((30, 60, 110), (250, 170, 110), (50, 90, 140), (30, 60, 110), (14, 30, 62), (255, 226, 170)),
    "paradise": ((90, 170, 230), (255, 240, 190), (70, 150, 90), (46, 120, 70), (28, 90, 56), (255, 250, 220)),
    "fire":     ((24, 6, 10), (190, 50, 20), (90, 20, 16), (56, 12, 12), (24, 6, 8), (255, 150, 60)),
}

class Canvas:
    def __init__(self, W, H, style, seed):
        self.W, self.H, self.style = W, H, style
        self.rng = random.Random(seed)
        self.ph = [self.rng.random() * 6.28 for _ in range(6)]
        self.stars = [(self.rng.random() * W, self.rng.random() * H * 0.45, self.rng.random()) for _ in range(140)]
        self.parts = [(self.rng.random(), self.rng.random(), self.rng.random()) for _ in range(70)]
        v = Image.new("L", (W, H), 0)
        ImageDraw.Draw(v).ellipse([-W * 0.25, -H * 0.35, W * 1.25, H * 1.35], fill=255)
        self.vig = ImageChops.multiply(Image.merge("RGB", [v.filter(ImageFilter.GaussianBlur(W // 11))] * 3), Image.new("RGB", (W, H), (255, 255, 255)))
        self.sky_cache = {}
        self.hz = 0.46 if H < W else 0.50   # দিগন্তের উচ্চতা (সাবটাইটেলের জন্য ওপরে)

    def sky(self, k):
        kk = round(k * 6) / 6
        if kk in self.sky_cache: return self.sky_cache[kk]
        W, H, st = self.W, self.H, self.style
        top0, bot0 = PAL[st][0], PAL[st][1]
        top = mix(tuple(int(c * 0.35) for c in top0), top0, kk)
        bot = mix(tuple(int(c * 0.55) for c in bot0), bot0, kk)
        y = np.linspace(0, 1, H)[:, None] / self.hz
        t = np.clip(y, 0, 1) ** 1.3
        arr = np.zeros((H, W, 3), np.float32)
        for i in range(3): arr[:, :, i] = top[i] + (bot[i] - top[i]) * t
        img = Image.fromarray(arr.astype(np.uint8))
        d = ImageDraw.Draw(img, "RGBA")
        sa = {"night": 255, "fire": 120, "desert": 255 * max(0, 1 - kk * 1.5), "sea": 255 * max(0, 1 - kk * 1.3), "paradise": 0}[st]
        for x, yy, b in self.stars:
            a = int(sa * (0.4 + 0.6 * b))
            if a > 0: d.ellipse([x - 2, yy - 2, x + 2, yy + 2], fill=(255, 255, 255, a))
        sx = W * (0.72 if H < W else 0.62)
        sy = H * lerp(self.hz + 0.06, self.hz - 0.14, kk)
        glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
        R = W * 0.14
        for r, a in [(R * 2.2, 40), (R * 1.5, 70), (R * 0.9, 110)]:
            gd.ellipse([sx - r, sy - r, sx + r, sy + r], fill=PAL[st][5] + (a,))
        glow = glow.filter(ImageFilter.GaussianBlur(W // 30)); img.paste(glow, (0, 0), glow)
        r = W * 0.028
        ImageDraw.Draw(img).ellipse([sx - r, sy - r, sx + r, sy + r], fill=PAL[st][5])
        self.sky_cache[kk] = img
        return img

    def ridge(self, d, base, amp, ph, col, off, freq):
        W, H = self.W, self.H
        pts = [(0, H)]
        for x in range(0, W + 16, 16):
            xx = x + off
            y = base * H + amp * H * (math.sin(xx * freq + ph) + 0.5 * math.sin(xx * freq * 2.3 + ph * 1.7) + 0.25 * math.sin(xx * freq * 5.1))
            pts.append((x, y))
        pts.append((W, H)); d.polygon(pts, fill=col)

    def frame(self, t, u):
        W, H, st = self.W, self.H, self.style
        P = PAL[st]
        img = self.sky(0.25 + 0.75 * ease(min(1, t * 1.2))).copy()
        d = ImageDraw.Draw(img, "RGBA")
        drift = t * W * 0.09
        hz = self.hz
        if st == "sea":
            for i, (b, c, sp) in enumerate([(hz + 0.02, P[2], 0.9), (hz + 0.08, P[3], 1.3), (hz + 0.16, P[4], 1.8)]):
                pts = [(0, H)]
                for x in range(0, W + 16, 16):
                    pts.append((x, (b + 0.012 * math.sin(x * 0.006 + u * sp + i) + 0.006 * math.sin(x * 0.017 - u * sp * 1.4)) * H))
                pts.append((W, H)); d.polygon(pts, fill=c)
        else:
            fq = 0.0035 * 1920 / W
            self.ridge(d, hz + 0.01, 0.018, self.ph[0], P[2], drift * 0.25, fq)
            self.ridge(d, hz + 0.07, 0.025, self.ph[1], P[3], drift * 0.6, fq * 1.5)
            self.ridge(d, hz + 0.15, 0.02, self.ph[2], P[4], drift * 1.1, fq * 1.2)
        # ভাসমান কণা: ধুলো/জোনাকি/স্ফুলিঙ্গ/আলো
        for i, (a, b, c) in enumerate(self.parts):
            if st == "fire":
                x = (a * W + math.sin(u * 2 + i) * 30) % W; y = H - ((u * (0.08 + c * 0.1) + b) % 1) * H * 0.9
                col = (255, int(120 + 100 * c), 40, int(200 * (1 - (H - y) / H)))
            elif st == "paradise":
                x = (a * W + u * 18 * (0.5 + c)) % W; y = (b * H * 0.8 + math.sin(u + i) * 14) % (H * 0.85)
                col = (255, 248, 200, int(110 + 100 * math.sin(u * 2 + i)))
            elif st == "night":
                x = (a * W + u * 6 * c) % W; y = b * H * 0.5
                col = (255, 255, 255, int(60 + 60 * math.sin(u * 3 + i * 2)))
            else:
                x = (a * W + u * 30 * (0.3 + c)) % W; y = H * (hz + 0.03 + 0.2 * b)
                col = (235, 190, 130, int(40 + 40 * c))
            r = 2 + 3 * c
            d.ellipse([x - r, y - r, x + r, y + r], fill=col)
        return ImageChops.multiply(img.convert("RGB"), self.vig)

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

def encode(W, H, cards, audio, out, canvas, sub, extra=None, thumb=None):
    """cards: [(text, dur, is_title)] ; extra(frame_img, k_global, total) → ছবি পরিবর্তনের সুযোগ"""
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                           "-i", "-", "-i", audio, "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", out], stdin=subprocess.PIPE)
    total_frames = sum(int(round(d * FPS)) for _, d, _ in cards)
    g = 0
    for text, dur, is_title in cards:
        n = int(round(dur * FPS)); card, box = sub.card(text, is_title)
        for k in range(n):
            t = g / max(1, total_frames - 1); u = g / FPS
            img = canvas.frame(t, u)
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
        canvas, sub = Canvas(W, H, ch["style"], n), Sub(W, H, False)
        cards, items = [], []
        if has_intro:
            cards.append((f"ঘটনা {from_bn(n)}: {ch['title']}", man[intro["id"]] + 1.0, True)); items.append((intro["id"], man[intro["id"]] + 1.0))
        for s in ch["scenes"]:
            d = man[s["id"]] + PAD; cards.append((s["text"], d, False)); items.append((s["id"], d))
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
            canvas, sub = Canvas(W, H, ch["style"], n * 10 + ri), Sub(W, H, True)
            cards = [(sc[i]["text"], man[i] + PAD, False) for i in ids]; items = [(i, man[i] + PAD) for i in ids]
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
            encode(W, H, cards, audio, out, canvas, sub, extra=extra)
            print("✅ রিলস:", out, f"{sum(c[1] for c in cards):.0f}s")

if __name__ == "__main__":
    main()
