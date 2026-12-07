#!/usr/bin/env python3
"""পরীক্ষামূলক ভিডিও: সূরা ফীল (৩টি দৃশ্য)। দৃশ্য কোডে আঁকা (স্তরে স্তরে, প্যারালাক্স), অডিও Kian কণ্ঠ।
চালাতে: python3 video/tools/make_test_video.py [আউটপুট.mp4]
দরকার: pillow(raqm), numpy, ffmpeg, বাংলা ফন্ট (fonts/noto-sans-bengali-*.woff2 থেকে TTF; fonttools+brotli)।
"""
import json, math, os, random, subprocess, sys, textwrap
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AUD = os.path.join(ROOT, "video/audio/test")
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, "video/out/test.mp4")
W, H, FPS, PAD = 1280, 720, 24, 0.5
FONT = os.environ.get("BN_FONT", "/home/claude/work/NotoBn.ttf")

FONT_LAT = os.environ.get("LAT_FONT", "/home/claude/work/NotoLat.ttf")
def font(sz, w=600, path=None):
    f = ImageFont.truetype(path or FONT, sz)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f

scripts = {s["id"]: s["text"] for s in json.load(open(os.path.join(ROOT, "video/scripts/test.json"), encoding="utf-8"))}
man = json.load(open(os.path.join(AUD, "manifest.json")))
scenes = [dict(id=m["id"], text=scripts[m["id"]], dur=m["seconds"] + PAD, wav=os.path.join(AUD, m["file"]), voice=m["seconds"]) for m in man]

def lerp(a, b, t): return a + (b - a) * t
def ease(t): return t * t * (3 - 2 * t)
def mix(c1, c2, t): return tuple(int(lerp(c1[i], c2[i], t)) for i in range(3))

def gradient(top, bot, hor=0.5):
    y = np.linspace(0, 1, H)[:, None]
    t = np.clip(y / hor, 0, 1)
    t = t ** 1.4
    arr = np.zeros((H, W, 3), np.float32)
    for i in range(3): arr[:, :, i] = (top[i] + (bot[i] - top[i]) * t)
    return arr

random.seed(7)
STARS = [(random.random() * W, random.random() * H * 0.4, random.random()) for _ in range(90)]
DUNES = [(random.random() * 6.28, random.random() * 6.28) for _ in range(3)]

def sky(t, sc):
    # ভোর: গাঢ় নীল থেকে কমলা
    k = {0: ease(min(1, t * 1.0)), 1: 1.0, 2: 0.85}[sc]
    top = mix((14, 20, 48), (52, 78, 130), k)
    bot = mix((120, 70, 70), (255, 176, 96), k)
    if sc == 2: top, bot = mix(top, (70, 40, 60), 0.4 * t), mix(bot, (230, 110, 70), 0.5 * t)
    img = Image.fromarray(gradient(top, bot).astype(np.uint8))
    d = ImageDraw.Draw(img, "RGBA")
    for x, y, b in STARS:
        a = int(255 * max(0, 1 - k * 1.6) * (0.5 + 0.5 * b))
        if a > 0: d.ellipse([x - 1.5, y - 1.5, x + 1.5, y + 1.5], fill=(255, 255, 255, a))
    # সূর্য
    sx, sy = W * 0.72, lerp(H * 0.52, H * 0.36, k) if sc == 0 else H * 0.36
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    for r, a in [(260, 40), (180, 70), (110, 110)]:
        gd.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(255, 205, 120, a))
    glow = glow.filter(ImageFilter.GaussianBlur(40)); img.paste(glow, (0, 0), glow)
    d = ImageDraw.Draw(img); d.ellipse([sx - 48, sy - 48, sx + 48, sy + 48], fill=(255, 236, 190))
    return img

def ridge(d, base, amp, ph, col, off=0.0, freq=0.004):
    pts = [(0, H)]
    for x in range(0, W + 8, 8):
        xx = x + off
        y = base + amp * (math.sin(xx * freq + ph[0]) + 0.5 * math.sin(xx * freq * 2.3 + ph[1]) + 0.25 * math.sin(xx * freq * 5.1))
        pts.append((x, y))
    pts.append((W, H)); d.polygon(pts, fill=col)

def kaaba(d, cx, base, s):
    w, h = 190 * s, 170 * s
    d.rectangle([cx - w / 2, base - h, cx + w / 2, base], fill=(18, 16, 20))
    d.rectangle([cx - w / 2, base - h * 0.82, cx + w / 2, base - h * 0.74], fill=(196, 160, 70))  # সোনালি পটি
    d.rectangle([cx - w * 0.12, base - h * 0.62, cx + w * 0.12, base - h * 0.2], outline=(196, 160, 70), width=max(2, int(3 * s)))

def elephant(d, x, base, s, ph, col=(14, 12, 16), flip=False):
    f = -1 if flip else 1
    def P(px, py): return (x + f * px * s, base + py * s)
    bob = math.sin(ph) * 3 * s
    # পা
    for i, ox in enumerate([-62, -34, 30, 58]):
        sw = math.sin(ph + i * 1.6) * 10
        d.polygon([P(ox - 11, -60 + bob), P(ox + 11, -60 + bob), P(ox + 9 + sw, 0), P(ox - 9 + sw, 0)], fill=col)
    # দেহ
    d.ellipse([*P(-90, -130 + bob), *P(80, -40 + bob)], fill=col) if not flip else d.ellipse([*P(80, -130 + bob), *P(-90, -40 + bob)], fill=col)
    # মাথা
    hx0, hx1 = (50, 125) if not flip else (125, 50)
    d.ellipse([*P(hx0, -140 + bob), *P(hx1, -55 + bob)], fill=col)
    # শুঁড়
    sw2 = math.sin(ph * 0.7) * 8
    d.line([P(118, -90 + bob), P(140, -45 + bob), P(136 + sw2, -5)], fill=col, width=max(3, int(16 * s)), joint="curve")
    # কান
    ex0, ex1 = (35, 80) if not flip else (80, 35)
    d.ellipse([*P(ex0, -135 + bob), *P(ex1, -70 + bob)], fill=mix(col, (40, 36, 44), 0.6))
    # দাঁত
    d.line([P(112, -70 + bob), P(150, -58 + bob)], fill=(220, 210, 190), width=max(2, int(4 * s)))

def bird(d, x, y, s, ph, col=(20, 18, 22)):
    w = math.sin(ph) * 18 * s
    d.line([(x - 26 * s, y - w), (x, y), (x + 26 * s, y - w)], fill=col, width=max(2, int(4 * s)), joint="curve")
    d.ellipse([x - 4 * s, y - 3 * s, x + 4 * s, y + 4 * s], fill=col)

def dust(img, x, y, r, a):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(lay).ellipse([x - r, y - r * 0.5, x + r, y + r * 0.5], fill=(190, 140, 90, a))
    lay = lay.filter(ImageFilter.GaussianBlur(r * 0.35)); img.paste(lay, (0, 0), lay)

def frame(sc, t, u):
    """sc: দৃশ্য নং, t: দৃশ্যের ভেতরে ০..১, u: সেকেন্ড"""
    img = sky(t, sc)
    d = ImageDraw.Draw(img)
    drift = t * 120  # ক্যামেরা ধীরে সরে
    ridge(d, H * 0.47, 26, DUNES[0], (96, 60, 62), off=drift * 0.2)
    ridge(d, H * 0.53, 34, DUNES[1], (62, 40, 44), off=drift * 0.5, freq=0.006)
    if sc == 0:
        dust(img, W * 0.3 - drift * 0.3, H * 0.47, 170, int(60 * t))
        d = ImageDraw.Draw(img)
        for i in range(26):  # দূরের সেনা বিন্দু
            x = W * 0.12 + i * 22 - drift * 0.2 + t * 80; d.ellipse([x, H * 0.465, x + 7, H * 0.485], fill=(30, 20, 24))
        ridge(d, H * 0.68, 20, DUNES[2], (30, 22, 26), off=drift, freq=0.005)
        kaaba(d, W * 0.25, H * 0.68, lerp(1.25, 1.6, ease(t)))
    elif sc == 1:
        for i in range(5):
            x = (-200 + i * 300 + t * 700) % (W + 400) - 200
            elephant(d, x, H * 0.64 + (i % 2) * 12, 0.82 - (i % 2) * 0.1, u * 5 + i * 1.3)
        dust(img, W * 0.5, H * 0.70, 380, 70); d = ImageDraw.Draw(img)
        ridge(d, H * 0.76, 18, DUNES[2], (22, 16, 20), off=drift * 1.2, freq=0.005)
    else:
        for i in range(5):  # হাতি দিশেহারা: পিছু হটে
            x = 120 + i * 250 - ease(t) * 260 * (1 if i % 2 else 0.5)
            elephant(d, x, H * 0.64 + (i % 2) * 12, 0.78, u * 6 + i * 1.3, flip=True, col=(26, 14, 18))
        ridge(d, H * 0.76, 18, DUNES[2], (22, 16, 20), off=drift * 1.2, freq=0.005)
        random.seed(3)
        for i in range(24):  # আবাবিল পাখির ঝাঁক
            bx = (random.random() * (W + 500) - 250 + t * 380) % (W + 500) - 250
            by = 60 + random.random() * 190 + 30 * math.sin(u * 2 + i)
            bird(d, bx, by, 0.7 + random.random() * 0.8, u * 11 + i)
        for i in range(30):  # কংকর
            px = (random.random() * W + t * 60) % W; py = ((t * 1.6 + random.random()) % 1) * H * 0.8 + 80
            d.ellipse([px - 3, py - 3, px + 3, py + 3], fill=(255, 190, 120))
    # ভিনেট
    v = Image.new("L", (W, H), 0); ImageDraw.Draw(v).ellipse([-W * 0.25, -H * 0.35, W * 1.25, H * 1.35], fill=255)
    v = v.filter(ImageFilter.GaussianBlur(120)); dark = Image.new("RGB", (W, H), (0, 0, 0))
    return Image.composite(img, dark, v)

F_SUB = font(40, 650); F_SUBL = font(40, 650, FONT_LAT)
def is_bn(ch): return "\u0980" <= ch <= "\u09ff" or ch in "\u200c\u200d\u0964\u0965"
def runs(text):
    out = []
    for ch in text:
        k = is_bn(ch) or (ch == " " and out and out[-1][0])
        if out and out[-1][0] == k: out[-1][1] += ch
        else: out.append([k, ch])
    return out
def twidth(d, text): return sum(d.textlength(r, font=F_SUB if k else F_SUBL) for k, r in runs(text))
def tdraw(d, x, y, text, fill):
    for k, r in runs(text):
        f = F_SUB if k else F_SUBL
        d.text((x, y), r, font=f, fill=fill); x += d.textlength(r, font=f)
def subtitle(img, text, a):
    lines = textwrap.wrap(text, 50)
    lh = 60; bh = lh * len(lines) + 34; y0 = H - bh - 28
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.rounded_rectangle([70, y0, W - 70, y0 + bh], 22, fill=(0, 0, 0, int(150 * a)))
    for i, ln in enumerate(lines):
        tw = twidth(od, ln)
        tdraw(od, (W - tw) / 2, y0 + 17 + i * lh, ln, (255, 246, 225, int(255 * a)))
    img = img.convert("RGBA"); img.alpha_composite(ov); return img.convert("RGB")

def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = os.path.join(os.path.dirname(OUT), "_a"); os.makedirs(tmp, exist_ok=True)
    parts = []
    for i, s in enumerate(scenes):
        p = os.path.join(tmp, f"{s['id']}.wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", s["wav"], "-af", "apad", "-t", f"{s['dur']:.3f}", "-ar", "44100", "-ac", "1", p], check=True)
        parts.append(p)
    lst = os.path.join(tmp, "list.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    audio = os.path.join(tmp, "all.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", audio], check=True)
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", audio, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", OUT],
                          stdin=subprocess.PIPE)
    total = 0
    for i, s in enumerate(scenes):
        n = int(round(s["dur"] * FPS))
        for k in range(n):
            t = k / max(1, n - 1); u = total / FPS
            img = frame(i, t, u)
            a = min(1, k / 8, (n - 1 - k) / 8) if True else 1
            fade = min(1.0, k / 10) * min(1.0, (n - 1 - k) / 10) if i in (0, len(scenes) - 1) else min(1.0, k / 10, (n - 1 - k) / 10)
            img = subtitle(img, s["text"], max(0.0, min(1.0, k / 8)))
            if fade < 1: img = Image.blend(Image.new("RGB", (W, H), (0, 0, 0)), img, max(0.0, fade))
            ff.stdin.write(img.tobytes()); total += 1
    ff.stdin.close(); ff.wait()
    print("✅", OUT, f"{total / FPS:.1f}s")

if __name__ == "__main__":
    main()
