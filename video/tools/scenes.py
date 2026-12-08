"""কথা অনুযায়ী দৃশ্য: প্রতিটি বাক্যের শব্দ দেখে পটভূমি বাছে, ক্যামেরা নাড়ায়, মিলিয়ে বদলায়।
কোনো মানুষ/প্রাণী/গায়েবি সত্তার আকৃতি আঁকা হয় না (শুধু প্রকৃতি, আলো, বস্তু-আবহ)।"""
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RULES = [  # ওপরেরটি আগে মেলে
    ("fire",   "আগুন অগ্নি জাহান্নাম ইবলীস ইবলিস শয়তান জিন শিখা"),
    ("garden", "জান্নাত বাগান উদ্যান"),
    ("rain",   "বৃষ্টি মেঘ বর্ষণ"),
    ("plants", "গাছ বৃক্ষ ফল শস্য উদ্ভিদ ফসল খাদ্য রিযিক"),
    ("clay",   "মাটি কাদা আদম মানুষ"),
    ("water",  "পানি সাগর সমুদ্র নদী আরশ"),
    ("mount",  "পাহাড় পর্বত"),
    ("light",  "ফেরেশতা নূর আলো ওহী সিজদা"),
    ("sunmoon","সূর্য চাঁদ চন্দ্র দিবস রাতদিন"),
    ("stars",  "তারকা নক্ষত্র প্রদীপ রাত কক্ষপথ"),
    ("cosmos", "ধোঁয়া আসমান আকাশ সবকিছুর"),
    ("earth",  "জমিন পৃথিবী ভূমি"),
    ("cosmos", "সৃষ্টি"),
]
SKY = {"fire": ((20,4,6),(170,45,15)), "garden": ((80,165,225),(250,238,190)), "rain": ((28,36,52),(110,128,148)),
       "plants": ((110,180,225),(240,225,170)), "clay": ((60,36,30),(205,140,90)), "water": ((12,34,78),(120,180,205)),
       "mount": ((70,100,160),(250,185,130)), "light": ((40,32,84),(255,226,160)), "sunmoon": ((10,16,48),(250,150,90)),
       "stars": ((3,5,20),(30,40,90)), "earth": ((2,4,16),(14,22,52)), "cosmos": ((10,4,30),(60,20,80))}

def pick(text, prev):
    for kind, words in RULES:
        if any(w in text for w in words.split()): return kind
    return prev

class Shot:
    def __init__(self, kind, W, H, seed):
        self.kind, self.W, self.H = kind, W, H
        r = self.r = random.Random(seed)
        self.p = [(r.random(), r.random(), r.random()) for _ in range(130)]
        self.zin = seed % 2 == 0
        top, bot = SKY[kind]
        t = np.linspace(0, 1, H)[:, None, None]
        a = np.array(top) + (np.array(bot) - np.array(top)) * t
        self.bg = Image.fromarray(np.repeat(a, W, 1).astype(np.uint8))
        d = ImageDraw.Draw(self.bg, "RGBA")
        if kind in ("stars", "earth", "cosmos", "sunmoon"):
            for x, y, b in self.p: d.ellipse([x*W, y*H*.7, x*W+1+3*b, y*H*.7+1+3*b], fill=(255,255,255,int(80+170*b)))
        if kind == "cosmos":
            g = Image.new("RGBA", (W, H)); gd = ImageDraw.Draw(g)
            for x, y, b in self.p[:28]:
                rr = W*(.04+.1*b); col = [(190,80,210),(70,120,230),(240,150,90)][int(b*29) % 3]
                gd.ellipse([x*W-rr, y*H-rr*.6, x*W+rr, y*H+rr*.6], fill=col+(80,))
            self.glow(g, W//28)
        if kind in ("sunmoon", "mount", "light", "water", "garden", "plants"):
            x = W*(.25+.5*r.random()); y = H*.26; g = Image.new("RGBA", (W, H)); gd = ImageDraw.Draw(g)
            for m, al in ((.2,50),(.11,100),(.05,200)): gd.ellipse([x-W*m, y-W*m, x+W*m, y+W*m], fill=(255,232,180,al))
            self.glow(g, W//45)
        d = ImageDraw.Draw(self.bg, "RGBA")
        if kind == "earth":
            R = W*.5; cx, cy = W*.5, H*.55+R*.72
            d.ellipse([cx-R-14, cy-R-14, cx+R+14, cy+R+14], fill=(110,180,255,90))
            d.ellipse([cx-R, cy-R, cx+R, cy+R], fill=(24,70,140,255))
            for x, y, b in self.p[:45]:
                px, py = cx+(x-.5)*R*1.5, cy-R*.9+y*R*.5
                d.ellipse([px-60*b, py-22*b, px+60*b, py+22*b], fill=(70,130,80,220))
        cols = {"mount": [(90,80,120),(60,50,80),(30,24,42)], "garden": [(80,160,100),(46,125,75),(22,85,52)],
                "plants": [(130,170,80),(100,130,56),(80,56,34)], "clay": [(150,95,62),(110,66,44),(68,40,28)],
                "rain": [(60,76,84),(40,54,60),(20,28,34)], "fire": [(80,18,12),(48,10,10),(20,5,6)]}.get(kind)
        if cols:
            for i, c in enumerate(cols):
                base, amp = H*(.52+.1*i), H*(.17 if kind == "mount" and i == 0 else .05)
                ph = r.random()*6
                d.polygon([(0,H)] + [(x, base - amp*abs(math.sin(x*(.0042+.001*i)*1920/W+ph)) - 8*math.sin(x*.03+i)) for x in range(0, W+12, 12)] + [(W,H)], fill=c)
        if kind == "garden" or kind == "plants":
            for x, y, b in self.p[:34]:
                px, py, s = x*W, H*(.6+.35*y), W*(.012+.02*y)
                d.rectangle([px-s*.15, py, px+s*.15, py+s*1.6], fill=(90,60,34)); d.ellipse([px-s, py-s*1.4, px+s, py+s*.4], fill=(24+int(50*b),110+int(60*b),52))
        if kind == "clay":
            for x, y, b in self.p: d.line([x*W, H*(.7+.3*y), x*W+60*b, H*(.7+.3*y)+18*(b-.5)], fill=(40,22,16,150), width=3)

    def glow(self, g, rad):
        g = g.filter(ImageFilter.GaussianBlur(rad)); self.bg.paste(g, (0, 0), g)

    def frame(self, u, prog):
        W, H, k = self.W, self.H, self.kind
        img = self.bg.copy(); d = ImageDraw.Draw(img, "RGBA")
        if k == "water":
            for i, c in enumerate([(40,110,160),(24,80,130),(12,50,95),(6,30,64)]):
                d.polygon([(0,H)] + [(x, H*(.5+.1*i) + H*.016*math.sin(x*.008+u*(1+.4*i)+i) + H*.007*math.sin(x*.021-u*1.7)) for x in range(0, W+16, 16)] + [(W,H)], fill=c)
        elif k == "light":
            cx, cy = W*.5, -H*.15
            for i in range(11):
                a = .35+i*.22+.05*math.sin(u*.7+i)
                d.polygon([(cx,cy), (cx+math.cos(a)*W*1.3, cy+math.sin(a)*W*1.3), (cx+math.cos(a+.07)*W*1.3, cy+math.sin(a+.07)*W*1.3)], fill=(255,240,200,34))
        for i, (x, y, b) in enumerate(self.p):
            if k == "rain":
                px, py = (x*W - u*90) % W, (y*H + u*H*(.9+b)) % H
                d.line([px, py, px-6, py+24+20*b], fill=(200,220,255,130), width=2)
            elif k == "fire":
                px, py = x*W + 25*math.sin(u*2+i), H - ((u*(.1+.16*b)+y) % 1)*H
                d.ellipse([px-3-4*b, py-3-4*b, px+3+4*b, py+3+4*b], fill=(255,int(110+120*b),30,int(220*py/H)))
            elif k in ("stars", "cosmos", "earth", "sunmoon") and i < 45:
                al = int(130+120*math.sin(u*3+i)); rr = 2+3*b
                d.ellipse([x*W-rr, y*H*.55-rr, x*W+rr, y*H*.55+rr], fill=(255,255,255,max(0,al)))
            elif k in ("garden", "light", "clay", "mount", "plants") and i < 60:
                px, py = (x*W + u*22*(.4+b)) % W, (y*H - u*14*b) % H
                d.ellipse([px-3, py-3, px+3, py+3], fill=(255,238,190,int(60+90*b)))
        if k == "stars":
            q = (u*.22) % 1
            sx, sy = W*(.1+.7*q), H*(.08+.25*q)
            d.line([sx-130, sy-46, sx, sy], fill=(255,255,255,int(220*(1-q))), width=3)
        # ক্যামেরা: ধীরে জুম + পাশে সরা
        z = 1.02 + .14*(prog if self.zin else 1-prog)
        cw, ch = W/z, H/z
        x0 = (W-cw)*(prog if self.zin else 1-prog); y0 = (H-ch)*.5
        return img.resize((W, H), Image.BILINEAR, box=(x0, y0, x0+cw, y0+ch))

class Director:
    """cards: [(text, dur, is_title)] → ফ্রেম g-এর পটভূমি"""
    def __init__(self, W, H, cards, seed, fps):
        self.spans, prev, g = [], "cosmos", 0
        for i, (text, dur, _) in enumerate(cards):
            n = int(round(dur*fps)); prev = pick(text, prev)
            self.spans.append((g, n, prev, seed*1000+i)); g += n
        self.W, self.H, self.fps, self.cache, self.i = W, H, fps, {}, 0

    def shot(self, i):
        if i not in self.cache:
            _, _, kind, s = self.spans[i]; self.cache = {k: v for k, v in self.cache.items() if k >= i-1}
            self.cache[i] = Shot(kind, self.W, self.H, s)
        return self.cache[i]

    def one(self, i, g):
        g0, n, _, _ = self.spans[i]
        return self.shot(i).frame(g/self.fps, min(1.0, (g-g0)/max(1, n)))

    def at(self, g):
        while self.i < len(self.spans)-1 and g >= self.spans[self.i+1][0]: self.i += 1
        img, k = self.one(self.i, g), g - self.spans[self.i][0]
        if self.i and k < self.fps*.7: img = Image.blend(self.one(self.i-1, g), img, k/(self.fps*.7))
        return img
