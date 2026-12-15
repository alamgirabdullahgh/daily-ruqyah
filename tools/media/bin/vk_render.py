"""vidkit রেন্ডার ইঞ্জিন। স্তর (layer): bgswap | light | fx | cards | subs | end — প্রতিটি আলাদা সুইচ।
ধাপ: মূল মাপে ডিকোড -> (bgswap) -> (light) -> ভিনিয়েট -> একবারেই বড় করা+জুম (warpAffine) -> শার্প -> ওভারলে -> এনকোড।
"""
import os, sys, json, subprocess, time, math
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

from vk import load_cfg, probe, out_size, sh, hook_save, FPS, HERE

FONT_DIR = os.path.join(HERE, "..", "fonts")
ease = lambda p: 1 - (1 - min(max(p, 0.0), 1.0)) ** 3
ease_io = lambda p: 0.5 - 0.5 * math.cos(math.pi * min(max(p, 0.0), 1.0))


def back(p):  # easeOutBack
    p = min(max(p, 0.0), 1.0) - 1
    return 1 + 2.70158 * p ** 3 + 1.70158 * p ** 2


def lerp(a, b, k):
    return [x + (y - x) * k for x, y in zip(a, b)]


def blend(img, rgba, x, y, am=1.0):
    """img uint8 HxWx3 এর ওপর rgba (uint8 hxwx4) বসায়; সীমার বাইরে ছাঁটে।"""
    h, w = rgba.shape[:2]
    H, W = img.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x1 <= x0 or y1 <= y0 or am <= 0:
        return
    src = rgba[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32)
    a = (src[..., 3:4] / 255.0) * min(am, 1.0)
    dst = img[y0:y1, x0:x1].astype(np.float32)
    img[y0:y1, x0:x1] = (dst * (1 - a) + src[..., :3] * a).astype(np.uint8)


class Engine:
    def __init__(self, cfg, only=None):
        self.cfg = cfg
        self.W, self.H = out_size(cfg)
        sw, sh_, _ = probe(cfg["src"])
        self.wn, self.hn = sw, sh_
        self.dur = float(cfg.get("duration", probe(cfg["src"])[2]))
        allon = {"light", "fx", "cards", "subs", "end", "inserts"}
        if cfg.get("bgswap", {}).get("enable"):
            allon.add("bgswap")
        self.on = allon if only is None else {only}
        self.on -= set(cfg.get("disable", []))
        fb = cfg.get("font_bold", os.path.join(FONT_DIR, "HindSiliguri-Bold.ttf"))
        fm = cfg.get("font_med", os.path.join(FONT_DIR, "HindSiliguri-Medium.ttf"))
        self.fb, self.fm = fb, fm
        self.cards = cfg.get("cards", [])
        self.secs = [c[0] for c in self.cards if c[2] == "sec"]
        self.moods = sorted(cfg.get("moods", [{"t": 0, "color": [200, 60, 60]}]), key=lambda m: m["t"])
        self.L = dict(style="sides", side=0.85, side_w=0.30, side_dark=0.40, dark=0.50, tint=0.62, glow=0.42, rim=0.8, top=400, bottom=1440, cx=0.5, cy=0.42)
        self.L.update(cfg.get("light", {}))
        self.Z = dict(push=0.022, punch=0.05, pivot=[540, 560])
        self.Z.update(cfg.get("zoom", {}))
        self.sx = None
        self._maps()
        self.cimg = [self._card_img(c) for c in self.cards] if "cards" in self.on else []
        self.subs = self._subs() if "subs" in self.on else []
        self._subcache = (None, None)
        self.ins = self._inserts() if "inserts" in self.on else []
        self.endimgs = self._end_imgs() if ("end" in self.on and cfg.get("end_card")) else None
        self.mask_files = None

    # ---------- সহায়ক মানচিত্র (মূল মাপে)
    def _maps(self):
        wn, hn, L = self.wn, self.hn, self.L
        sy = hn / self.H
        yy, xx = np.mgrid[0:hn, 0:wn].astype(np.float32)
        top, bot = L["top"] * sy, L["bottom"] * sy
        rt, rb = L.get("ramp_top", 220) * sy, 24 * sy
        P = np.clip((yy - top) / rt, 0, 1) * np.clip((bot - yy) / rb, 0, 1)
        P = (P * P * (3 - 2 * P)).astype(np.float32)
        self.P = P  # সুরক্ষিত অঞ্চল (ব্যানার ও নিচের ক্যাপশন) = 0
        r2 = ((xx / wn - L["cx"]) / 0.55) ** 2 + ((yy / hn - L["cy"]) / 0.5) ** 2
        self.glow = np.exp(-r2).astype(np.float32)
        d2 = ((xx / wn - 0.5) / 0.75) ** 2 + ((yy / hn - 0.5) / 0.75) ** 2
        self.vig = (1 - 0.30 * np.clip(d2, 0, 1.5) ** 1.3).astype(np.float32)[..., None]

    def mood(self, t):
        ms = self.moods
        col = ms[0]["color"]
        for i in range(1, len(ms)):
            k = (t - (ms[i]["t"] - 0.3)) / 1.0
            if k >= 1:
                col = ms[i]["color"]
            elif k > 0:
                col = lerp(ms[i - 1]["color"], ms[i]["color"], ease_io(k))
                break
            else:
                break
        return np.array(col, np.float32) / 255

    # ---------- মাস্ক
    def open_mask(self, a, d):
        md = os.path.join(self.cfg["work"], "matte")
        if not os.path.isdir(md):
            return None
        mc = float(self.cfg.get("matte_chunk", 25))
        fs = sorted(f for f in os.listdir(md) if f.endswith(".mp4") and ".part" not in f)
        i = int(a // mc)
        if i >= len(fs):
            return None
        lst = os.path.join(self.cfg["work"], f"mlist_{i}.txt")
        open(lst, "w").write("".join(f"file '{os.path.join(md, f)}'\n" for f in fs[i:]))
        return subprocess.Popen(["ffmpeg", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-ss", str(a - i * mc),
                                 "-t", str(d), "-vf", f"fps={FPS},format=gray", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                                stdout=subprocess.PIPE)

    def decode(self, a, d):
        g = self.cfg.get("grade", {})
        vf = (f"fps={FPS},hqdn3d={g.get('denoise', 1.5)}:{g.get('denoise', 1.5)}:3:3,"
              f"eq=contrast={g.get('contrast', 1.06)}:saturation={g.get('sat', 1.08)}:brightness={g.get('bright', -0.01)},"
              f"colorbalance=rh={g.get('warm', 0.04)}:bh={-g.get('warm', 0.04)}:rs=-0.02:bs=0.03")
        return subprocess.Popen(["ffmpeg", "-v", "error", "-ss", str(a), "-i", self.cfg["src"], "-t", str(d), "-vf", vf,
                                 "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)

    # ---------- স্তর: ব্যাকগ্রাউন্ড বদল (আলাদা, ডিফল্টে বন্ধ)
    def bgswap(self, img, m):
        b = self.cfg.get("bgswap", {})
        top = np.array(b.get("top", b.get("color", [20, 30, 60])), np.float32) / 255
        bot = np.array(b.get("bottom", b.get("color", [8, 12, 28])), np.float32) / 255
        k = np.linspace(0, 1, self.hn, dtype=np.float32)[:, None, None]
        new = top * (1 - k) + bot * k
        new = np.broadcast_to(new, img.shape)
        w = (1 - m)[..., None] * self.P[..., None]
        return img * (1 - w) + new * w

    # ---------- স্তর: লাইটিং (আসল দেয়াল থাকে; শুধু আলো/গ্লো/রিম)
    def light_sides(self, img, m, t):
        """আসল দেয়াল থাকে; দুই পাশ থেকে হালকা নরম আলো (বাঁ: উষ্ণ, ডান: শীতল), বক্তার ধারে সেই আলোর রিম।"""
        L = self.L
        mc = self.mood(t)
        warm = np.array([1.0, 0.80, 0.55], np.float32) * 0.65 + mc * 0.35
        cool = np.array([0.55, 0.75, 1.0], np.float32) * 0.65 + mc * 0.35
        if self.sx is None:
            yy, xx = np.mgrid[0:self.hn, 0:self.wn].astype(np.float32)
            sx = xx / self.wn
            vert = np.exp(-(((yy / self.hn) - 0.48) / 0.40) ** 2)
            self.sx = (np.exp(-(sx / L["side_w"]) ** 2) * vert, np.exp(-(((1 - sx)) / L["side_w"]) ** 2) * vert)
        left, right = self.sx
        bg = (1 - m) * self.P
        dim = 1 - L["side_dark"] * bg * (1 - 0.5 * np.maximum(left, right))
        out = img * dim[..., None]
        w = self.P * (bg + 0.6 * (1 - bg))
        add = (left[..., None] * warm + right[..., None] * cool) * (L["side"] * w[..., None])
        out = 1 - (1 - out) * (1 - np.clip(add, 0, 0.92))
        inner = np.clip(m - cv2.GaussianBlur(m, (0, 0), 5 * self.wn / 478), 0, 1)[..., None]
        out = 1 - (1 - out) * (1 - inner * (left[..., None] * warm + right[..., None] * cool) * 0.9)
        return out

    def light(self, img, m, t):
        L = self.L
        if L.get("style") == "sides":
            return self.light_sides(img, m, t)
        col = self.mood(t)
        bg = (1 - m) * self.P
        g = self.glow
        # দেয়াল গাঢ় (কেন্দ্রে একটু উজ্জ্বল) + জেল-আলোর রঙ
        dim = 1 - L["dark"] * bg * (1 - 0.55 * g)
        a = bg * L["tint"] * (0.55 + 0.45 * g)
        out = img * (1 - a[..., None] * (1 - col)) * dim[..., None]
        halo = cv2.GaussianBlur(m, (0, 0), 7 * self.wn / 478)
        rim = np.clip(halo * 1.5 - m, 0, 1) * (1 - m) * self.P
        lit = np.clip(col * 1.2 + 0.1, 0, 1)
        add = (g * bg * L["glow"] + rim * L["rim"] * 0.5)[..., None]
        out = 1 - (1 - out) * (1 - add * lit)  # screen
        inner = np.clip(m - cv2.GaussianBlur(m, (0, 0), 4 * self.wn / 478), 0, 1)[..., None]
        out = 1 - (1 - out) * (1 - inner * lit * 0.25)
        return out

    # ---------- ট্রানজিশন/জুম
    def zoom_at(self, t):
        z = 1.0
        pts = [0.0] + self.secs + [self.dur]
        pts = sorted(set(pts))
        for i in range(len(pts) - 1):
            if pts[i] <= t < pts[i + 1]:
                p = ease_io((t - pts[i]) / max(pts[i + 1] - pts[i], 0.1))
                z = 1 + self.Z["push"] * (p if i % 2 == 0 else 1 - p)
        for s in self.secs:
            dt = t - s
            if 0 <= dt < 0.6:
                z += self.Z["punch"] * (1 - ease(dt / 0.6))
        for c in self.cards:
            if c[2] == "card":
                dt = t - c[0]
                if 0 <= dt < 0.3:
                    z += 0.010 * math.sin(math.pi * dt / 0.3)
        return z

    def warp(self, img, z):
        s = max(self.W / self.wn, self.H / self.hn)
        ox, oy = (self.W - self.wn * s) / 2, (self.H - self.hn * s) / 2
        px, py = self.Z["pivot"]
        M = np.array([[z * s, 0, px + (ox - px) * z], [0, z * s, py + (oy - py) * z]], np.float32)
        return cv2.warpAffine(img, M, (self.W, self.H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

    # ---------- কার্ড
    def _card_img(self, c):
        s, e, kind, badge, text = c[:5]
        mc = (self.mood(s) * 255).astype(int)
        gold = (240, 196, 84)
        navy = (12, 22, 44)
        w, h = (1000, 200) if kind == "card" else (1000, 230)
        pad = 40
        im = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        sh_ = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh_).rounded_rectangle((pad, pad + 12, pad + w, pad + h + 12), 34, fill=(0, 0, 0, 120))
        from PIL import ImageFilter
        im = Image.alpha_composite(im, sh_.filter(ImageFilter.GaussianBlur(14)))
        d = ImageDraw.Draw(im)
        if kind == "card":
            fill = tuple(int(navy[i] * 0.8 + mc[i] * 0.2) for i in range(3)) + (232,)
        else:
            fill = tuple(int(navy[i] * 0.45 + mc[i] * 0.55) for i in range(3)) + (240,)
        d.rounded_rectangle((pad, pad, pad + w, pad + h), 34, fill=fill, outline=gold + (255,), width=3)
        d.rounded_rectangle((pad + 10, pad + 10, pad + w - 10, pad + h - 10), 26, outline=gold + (70,), width=1)
        F = lambda sz, b=True: ImageFont.truetype(self.fb if b else self.fm, sz)
        lines = text.split("\n")
        cx = pad + w / 2
        if kind == "card":
            d.ellipse((pad + 34, pad + 40, pad + 154, pad + 160), fill=gold + (255,))
            if badge == "✓":
                d.line([(pad + 64, pad + 102), (pad + 88, pad + 128), (pad + 126, pad + 74)], fill=navy + (255,), width=14, joint="curve")
            else:
                d.text((pad + 94, pad + 98), badge, font=F(74), fill=navy + (255,), anchor="mm")
            cx = pad + (180 + w) / 2
            rows = [(t, F(58 if len(lines) == 2 else 62), (255, 255, 255, 255)) for t in lines]
            maxw = 780
        else:
            rows = ([(badge, F(40, False), gold + (255,))] if badge else []) + [(t, F(66), (255, 255, 255, 255)) for t in lines]
            maxw = 940
        step = 80 if len(rows) < 3 else 64
        y = pad + h / 2 - step * (len(rows) - 1) / 2
        for t, f, col in rows:
            while d.textlength(t, font=f) > maxw:
                f = ImageFont.truetype(f.path, f.size - 2)
            d.text((cx, y), t, font=f, fill=col, anchor="mm")
            y += step
        return np.array(im)

    def draw_cards(self, img, t):
        for c, ci in zip(self.cards, self.cimg):
            s, e, kind = c[0], c[1], c[2]
            if not (s <= t < e):
                continue
            i = (t - s) / 0.5
            o = (t - (e - 0.28)) / 0.28
            ph, pw = ci.shape[:2]
            if kind == "card":
                x = int((self.W - pw) / 2 + (1 - back(i)) * 900 - ease(o) * 900)
                a = ease(i * 2) * (1 - ease(o))
                blend(img, ci, x, 405 - 40, a)
            else:
                z = 0.72 + 0.28 * back(i) + 0.05 * ease(o)
                a = ease(i * 2) * (1 - ease(o))
                r = cv2.resize(ci, (int(pw * z), int(ph * z)), interpolation=cv2.INTER_AREA)
                blend(img, r, (self.W - r.shape[1]) // 2, 520 - r.shape[0] // 2, a)
            p = (t - s - 0.5) / 0.6  # সোনালি আলোর ঝলক
            if 0 < p < 1 and kind == "card":
                x = int(60 + p * 1000)
                gl = np.zeros((6, 200, 4), np.uint8)
                gl[..., :3] = (255, 245, 200)
                gl[..., 3] = (255 * (1 - np.abs(np.linspace(-1, 1, 200)))).astype(np.uint8)
                blend(img, gl, x - 100, 405 + 160, 0.9 * (1 - ease(o)))


    # ---------- ভাসমান ইনসার্ট (ছবি/আইকন+লেখা): পেছন ঝাপসা, ভেসে আসে, সরে যায়
    def _icon(self, kind, n=210):
        gold = (240, 196, 84, 255)
        im = Image.new("RGBA", (n * 2, n * 2), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        c = n
        if kind == "moon":
            d.ellipse((c - 150, c - 150, c + 150, c + 150), fill=gold)
            d.ellipse((c - 70, c - 190, c + 190, c + 110), fill=(0, 0, 0, 0))
            for (x, y, r) in ((c + 90, c - 70, 14), (c + 140, c + 10, 10), (c + 60, c + 70, 9)):
                d.ellipse((x - r, y - r, x + r, y + r), fill=gold)
        elif kind == "warning":
            d.polygon([(c, c - 160), (c + 175, c + 130), (c - 175, c + 130)], outline=gold, width=18)
            d.rounded_rectangle((c - 12, c - 60, c + 12, c + 40), 8, fill=gold)
            d.ellipse((c - 15, c + 62, c + 15, c + 92), fill=gold)
        elif kind == "bolt":
            d.polygon([(c + 40, c - 170), (c - 90, c + 10), (c - 10, c + 10), (c - 50, c + 170), (c + 100, c - 40), (c + 20, c - 40)], fill=gold)
        elif kind == "plus":
            d.rounded_rectangle((c - 38, c - 150, c + 38, c + 150), 22, fill=gold)
            d.rounded_rectangle((c - 150, c - 38, c + 150, c + 38), 22, fill=gold)
        elif kind == "shield":
            d.polygon([(c, c - 165), (c + 140, c - 110), (c + 125, c + 50), (c, c + 165), (c - 125, c + 50), (c - 140, c - 110)], fill=gold)
            d.line([(c - 55, c), (c - 10, c + 50), (c + 65, c - 45)], fill=(12, 22, 44, 255), width=24, joint="curve")
        return im.crop((c - 190, c - 190, c + 190, c + 190)).resize((200, 200), Image.LANCZOS)

    def _inserts(self):
        out = []
        for it in self.cfg.get("inserts", []):
            s, e, kind, content, text = it[:5]
            W, H = 820, 540
            pad = 50
            im = Image.new("RGBA", (W + pad * 2, H + pad * 2), (0, 0, 0, 0))
            from PIL import ImageFilter
            sh_ = Image.new("RGBA", im.size, (0, 0, 0, 0))
            ImageDraw.Draw(sh_).rounded_rectangle((pad, pad + 16, pad + W, pad + H + 16), 44, fill=(0, 0, 0, 150))
            im = Image.alpha_composite(im, sh_.filter(ImageFilter.GaussianBlur(18)))
            d = ImageDraw.Draw(im)
            d.rounded_rectangle((pad, pad, pad + W, pad + H), 44, fill=(12, 22, 44, 238), outline=(240, 196, 84, 255), width=4)
            d.rounded_rectangle((pad + 12, pad + 12, pad + W - 12, pad + H - 12), 34, outline=(240, 196, 84, 70), width=1)
            if kind == "image" and os.path.exists(os.path.join(self.cfg["_base"], content)):
                pic = Image.open(os.path.join(self.cfg["_base"], content)).convert("RGBA")
                pic.thumbnail((W - 60, H - 170))
                msk = Image.new("L", pic.size, 0)
                ImageDraw.Draw(msk).rounded_rectangle((0, 0, pic.size[0], pic.size[1]), 28, fill=255)
                im.paste(pic, (pad + (W - pic.size[0]) // 2, pad + 30), msk)
                ty = pad + H - 70
            else:
                ic = self._icon(content)
                im.alpha_composite(ic, (pad + (W - 200) // 2, pad + 50))
                ty = pad + H - 110
            f = ImageFont.truetype(self.fb, 72)
            while d.textlength(text, font=f) > W - 80:
                f = ImageFont.truetype(self.fb, f.size - 3)
            d.text((pad + W / 2, ty), text, font=f, fill=(255, 255, 255, 255), anchor="mm")
            out.append((s, e, np.array(im)))
        return out

    def insert_strength(self, t):
        a = 0.0
        for s, e, _ in self.ins:
            a = max(a, ease((t - s) / 0.35) * (1 - ease((t - (e - 0.4)) / 0.4)))
        return a

    def draw_inserts(self, out, t):
        for s, e, im in self.ins:
            if not (s <= t < e):
                continue
            i, o = (t - s) / 0.55, (t - (e - 0.45)) / 0.45
            z = (0.55 + 0.45 * back(i)) * (1 - 0.08 * ease(o))
            a = ease(i * 2) * (1 - ease(o))
            bob = 14 * math.sin(2 * math.pi * (t - s) / 2.6)
            r = cv2.resize(im, (int(im.shape[1] * z), int(im.shape[0] * z)), interpolation=cv2.INTER_AREA)
            blend(out, r, (self.W - r.shape[1]) // 2, int(900 + bob - ease(o) * 160 - r.shape[0] / 2), a)

    # ---------- সাবটাইটেল (চলমান, শব্দ-হাইলাইট)
    def _subs(self):
        p = self.cfg.get("subs")
        if not p or not os.path.exists(p):
            return []
        segs = json.load(open(p, encoding="utf-8"))
        S = self.cfg.get("sub_style", {})
        mw = S.get("max_words", 4)
        out = []
        for g in segs:
            words = g["text"].split()
            n = max(1, math.ceil(len(words) / mw))
            per = math.ceil(len(words) / n)
            groups = [words[i:i + per] for i in range(0, len(words), per)]
            tot = sum(len("".join(w)) + 1 for w in groups)
            t = g["s"]
            for w in groups:
                dt = (g["e"] - g["s"]) * (len("".join(w)) + 1) / tot
                out.append({"s": t, "e": t + dt, "w": w})
                t += dt
        return out

    def draw_subs(self, img, t):
        S = self.cfg.get("sub_style", {})
        if t >= self.cfg.get("end_card", {}).get("start", 1e9) - 0.2:
            return
        for L in self.subs:
            if not (L["s"] - 0.02 <= t < L["e"] + 0.12):
                continue
            ws = L["w"]
            wl = np.array([len(w) + 0.5 for w in ws])
            k = min(max((t - L["s"]) / max(L["e"] - L["s"], 0.1), 0), 0.999)
            act = int(np.searchsorted(np.cumsum(wl) / wl.sum(), k, side="right"))
            key = (id(L), act)
            if self._subcache[0] != key:
                self._subcache = (key, self._sub_img(ws, act, S))
            im = self._subcache[1]
            i = (t - L["s"]) / 0.14
            o = (t - L["e"]) / 0.12
            dy = int((1 - ease(i)) * 16)
            a = ease(i) * (1 - min(max(o, 0), 1))
            blend(img, im, (self.W - im.shape[1]) // 2, int(S.get("y", 1250)) - im.shape[0] // 2 + dy, a)
            return

    def _sub_img(self, ws, act, S):
        size = S.get("size", 66)
        f = ImageFont.truetype(self.fb, size)
        sp = f.getlength(" ")
        tot = sum(f.getlength(w) for w in ws) + sp * (len(ws) - 1)
        W = int(tot) + 80
        H = int(size * 1.9)
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        x = 40
        for i, w in enumerate(ws):
            col = (255, 214, 90, 255) if i == act else (255, 255, 255, 255)
            d.text((x, H // 2), w, font=f, fill=col, anchor="lm", stroke_width=7, stroke_fill=(8, 12, 24, 255))
            x += f.getlength(w) + sp
        return np.array(im)

    # ---------- শেষের যোগাযোগ পর্দা
    def _end_imgs(self):
        E = self.cfg["end_card"]
        out = []
        for txt, y, sz, col in E["lines"]:
            f = ImageFont.truetype(self.fb, sz)
            w = int(f.getlength(txt)) + 60
            im = Image.new("RGBA", (w, int(sz * 1.6)), (0, 0, 0, 0))
            ImageDraw.Draw(im).text((w // 2, im.height // 2), txt, font=f, fill=tuple(col) + (255,), anchor="mm")
            out.append((np.array(im), y))
        bg = np.zeros((self.H, self.W, 4), np.uint8)
        top, bot = np.array([14, 26, 54]), np.array([6, 12, 30])
        k = np.linspace(0, 1, self.H)[:, None]
        bg[..., :3] = (top * (1 - k[..., None]) + bot * k[..., None]).astype(np.uint8)
        bg[..., 3] = 255
        pil = Image.fromarray(bg)
        ImageDraw.Draw(pil).rounded_rectangle((50, 330, self.W - 50, 1500), 50, outline=(240, 196, 84), width=4)
        return np.array(pil), out

    def draw_end(self, img, t):
        E = self.cfg["end_card"]
        s = E["start"]
        if t < s:
            return
        bg, lines = self.endimgs
        a = ease((t - s) / 0.7)
        blend(img, bg, 0, 0, a)
        for i, (im, y) in enumerate(lines):
            la = ease((t - s - 0.25 - i * 0.12) / 0.45)
            off = int((1 - la) * 30)
            blend(img, im, (self.W - im.shape[1]) // 2, y - im.shape[0] // 2 + off, la)

    # ---------- এক ফ্রেম
    def frame(self, raw, mraw, t):
        img = np.frombuffer(raw, np.uint8).reshape(self.hn, self.wn, 3).astype(np.float32) / 255
        m = None
        if mraw is not None and len(mraw) == self.wn * self.hn:
            m = np.frombuffer(mraw, np.uint8).reshape(self.hn, self.wn).astype(np.float32) / 255
            m = np.clip((m - 0.12) / 0.76, 0, 1)
        if m is not None:
            if "bgswap" in self.on:
                img = self.bgswap(img, m)
            if "light" in self.on:
                img = self.light(img, m, t)
        if "light" in self.on:
            img = img * (self.vig * 0.6 + 0.4 + (1 - self.P[..., None]) * 0.4).clip(0, 1)
        img = np.clip(img, 0, 1)
        z = self.zoom_at(t) if "fx" in self.on else 1.0
        out = self.warp((img * 255).astype(np.uint8), z)
        bl = cv2.GaussianBlur(out, (0, 0), 1.6)
        out = cv2.addWeighted(out, 1.55, bl, -0.55, 0)  # হালকা আনশার্প
        if "fx" in self.on:
            for s in self.secs:
                dt = t - s
                if 0 <= dt < 0.2:
                    k = int(60 * (1 - dt / 0.2)) | 1
                    out = cv2.blur(out, (k, 1))
                if 0 <= dt < 0.35:
                    fl = 0.5 * math.exp(-dt / 0.09)
                    out = np.clip(out.astype(np.float32) + fl * 255 * np.array([1, 0.95, 0.8], np.float32), 0, 255).astype(np.uint8)
        if "inserts" in self.on and self.ins:
            a = self.insert_strength(t)
            if a > 0.01:
                bl2 = cv2.GaussianBlur(out, (0, 0), 1 + 7 * a)
                out = (bl2.astype(np.float32) * (1 - 0.45 * a)).astype(np.uint8)
        if "cards" in self.on:
            self.draw_cards(out, t)
        if "inserts" in self.on and self.ins:
            self.draw_inserts(out, t)
        if "subs" in self.on:
            self.draw_subs(out, t)
        if "end" in self.on and self.endimgs:
            self.draw_end(out, t)
        if "cards" in self.on or "end" in self.on:
            out[0:10, : int(self.W * t / self.dur)] = (240, 196, 84)
        k = None
        if t < 0.35:
            k = t / 0.35
        elif t > self.dur - 0.6:
            k = (self.dur - t) / 0.6
        if k is not None:
            out = (out.astype(np.float32) * max(0.0, min(k, 1.0))).astype(np.uint8)
        return out


def render_chunk(eng, a, b, out):
    d = b - a
    dec = eng.decode(a, d)
    mk = eng.open_mask(a, d) if (eng.on & {"light", "bgswap"}) else None
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{eng.W}x{eng.H}",
                            "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "22",
                            "-maxrate", "2000k", "-bufsize", "4000k", "-pix_fmt", "yuv420p", "-g", "60", out],
                           stdin=subprocess.PIPE)
    fs = eng.wn * eng.hn * 3
    for n in range(int(round(d * FPS))):
        raw = dec.stdout.read(fs)
        if len(raw) < fs:
            break
        mraw = mk.stdout.read(eng.wn * eng.hn) if mk else None
        enc.stdin.write(eng.frame(raw, mraw, a + n / FPS).tobytes())
    enc.stdin.close()
    enc.wait()
    dec.kill()
    if mk:
        mk.kill()


def cmd_render(a, only=None):
    """vid-render cfg.json            : পুরো রেন্ডার (ভাগে ভাগে, resume-যোগ্য)
       vid-render cfg.json test t1 t2 : নির্বাচিত সময়ের ফ্রেম work/test.png-এ (যাচাই)"""
    cfg = load_cfg(a[0])
    eng = Engine(cfg, only)
    if len(a) > 1 and a[1] == "test":
        ts = [float(x) for x in a[2:]] or [1, 20, 40, 60, 90, 100]
        tiles = []
        for t in ts:
            dec = eng.decode(t, 0.2)
            mk = eng.open_mask(t, 0.2) if (eng.on & {"light", "bgswap"}) else None
            raw = dec.stdout.read(eng.wn * eng.hn * 3)
            mraw = mk.stdout.read(eng.wn * eng.hn) if mk else None
            dec.kill()
            if mk:
                mk.kill()
            tiles.append(cv2.resize(eng.frame(raw, mraw, t), (int(os.environ.get("VK_TILE", 360)), int(os.environ.get("VK_TILE", 360)) * 16 // 9), interpolation=cv2.INTER_AREA))
        cols = min(6, len(tiles))
        rows = [np.hstack(tiles[i:i + cols] + [np.zeros_like(tiles[0])] * (cols - len(tiles[i:i + cols]))) for i in range(0, len(tiles), cols)]
        p = os.path.join(cfg["work"], "test.png")
        cv2.imwrite(p, cv2.cvtColor(np.vstack(rows), cv2.COLOR_RGB2BGR))
        print("test ->", p)
        return 0
    cd = os.path.join(cfg["work"], "chunks" if only is None else f"chunks_{only}")
    os.makedirs(cd, exist_ok=True)
    cl = float(cfg.get("render_chunk", 10))
    t0, budget = time.time(), float(cfg.get("budget", 230))
    n = int(math.ceil(eng.dur / cl))
    for i in range(n):
        out = os.path.join(cd, f"c{i:03d}.mp4")
        if os.path.exists(out):
            continue
        if time.time() - t0 > budget:
            print(f"budget শেষ ({i}/{n}); আবার চালাও")
            return 3
        a_, b_ = i * cl, min((i + 1) * cl, eng.dur)
        render_chunk(eng, a_, b_, out + ".part.mp4")
        os.rename(out + ".part.mp4", out)
        print("render", i, f"{a_:.0f}-{b_:.0f}", f"{time.time() - t0:.0f}s", flush=True)
        hook_save(cfg, [out])
    print("render সম্পূর্ণ")
    return 0
