#!/usr/bin/env python3
"""৩D পটভূমি-প্লেট: video/3d/index.html (Three.js, স্কিল cinematic-3d-video) → ১২ ধরন × ২ ভ্যারিয়েন্ট × ১৬ সে. লুপ।
ব্যবহার: python3 video/tools/plates.py build <আউট-ফোল্ডার> [--chrome PATH] [--skill DIR]   # রেন্ডার + ২৪টি স্লট-ক্লিপ (land/portrait)
Director: PlateDirector — বাক্যের শব্দ থেকে ধরন (scenes.pick) বেছে সেই ধরনের স্লট-ক্লিপ চালায়, ধরন বদলালে ০.৬ সে. মিলিয়ে যায়।"""
import os, subprocess, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes import pick

KINDS = ["water","stars","mount","garden","plants","clay","fire","light","rain","sunmoon","earth","cosmos"]
LOOP = 16
MAP = {"fire":"fire","garden":"garden","rain":"rain","plants":"plants","clay":"clay","water":"water","mount":"mount",
       "light":"light","sunmoon":"sunmoon","stars":"stars","earth":"earth","cosmos":"cosmos"}

def build_kind(out, name, chrome=None, skill=None):
    """একটি ধরনের ২ ভ্যারিয়েন্ট × (land, portrait) = ৪টি ১৬ সে. ক্লিপ সরাসরি রেন্ডার (--start/--duration)। সমান্তরাল জবের জন্য।"""
    skill = skill or os.environ.get("C3D_SKILL", "/home/claude/cinematic-3d-video")
    render = os.path.join(skill, "scripts", "render.mjs"); scene = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "3d", "index.html")
    env = dict(os.environ)
    if chrome: env["CHROME_PATH"] = chrome
    os.makedirs(out, exist_ok=True); k = KINDS.index(name)
    for tag, (w, h) in {"land": (1280, 720), "portrait": (720, 1280)}.items():
        for v in (0, 1):
            dst = os.path.join(out, f"{name}_{v}_{tag}.mp4")
            if os.path.exists(dst): continue
            subprocess.run(["node", render, scene, "--out", dst, "--width", str(w), "--height", str(h), "--fps", "24", "--workers", "auto",
                            "--start", str((k * 2 + v) * LOOP), "--duration", str(LOOP), "--crf", "16"], check=True, env=env)
    print("✅", name, out)

def build(out, chrome=None, skill=None):
    skill = skill or os.environ.get("C3D_SKILL", "/home/claude/cinematic-3d-video")
    render = os.path.join(skill, "scripts", "render.mjs"); scene = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "3d", "index.html")
    env = dict(os.environ); 
    if chrome: env["CHROME_PATH"] = chrome
    os.makedirs(out, exist_ok=True)
    for tag, (w, h) in {"land": (1280, 720), "portrait": (720, 1280)}.items():
        full = os.path.join(out, f"plates_{tag}.mp4")
        if not os.path.exists(full):
            subprocess.run(["node", render, scene, "--out", full, "--width", str(w), "--height", str(h), "--fps", "24", "--workers", "auto"], check=True, env=env)
        for k, name in enumerate(KINDS):
            for v in (0, 1):
                dst = os.path.join(out, f"{name}_{v}_{tag}.mp4"); s = (k * 2 + v) * LOOP
                if not os.path.exists(dst):
                    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(s), "-i", full, "-t", str(LOOP), "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-an", "-pix_fmt", "yuv420p", dst], check=True)
    print("✅ প্লেট তৈরি:", out)

class PlateDirector:
    """.at(g) → PIL ছবি। g অবশ্যই ০,১,২… ক্রমে ডাকতে হবে (encode() তাই করে)।"""
    def __init__(self, W, H, cards, canvas, fps, plate_dir, portrait):
        self.W, self.H, self.fps, self.dir, self.tag = W, H, fps, plate_dir, "portrait" if portrait else "land"
        self.shots, prev, g = [], "water", 0
        for i, (text, dur, is_title) in enumerate(cards):
            n = int(round(dur * fps)); kind = pick(text, prev); prev = kind
            if self.shots and self.shots[-1]["kind"] == kind and not is_title:
                self.shots[-1]["end"] += n          # একই ধরন → একই শটে জোড়া, কাট নেই
            else:
                self.shots.append({"kind": kind, "start": g, "end": g + n, "v": (len(self.shots) + canvas) % 2})
            g += n
        self.i = -1; self.proc = None; self.last = None; self.fade_from = None; self.fsz = W * H * 3
    def _open(self, sh):
        if self.proc: self.proc.stdout.close(); self.proc.kill(); self.proc.wait()
        off = (sh["start"] / self.fps) % LOOP
        clip = os.path.join(self.dir, f"{MAP[sh['kind']]}_{sh['v']}_{self.tag}.mp4")
        self.proc = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-stream_loop", "-1", "-ss", f"{off:.3f}", "-i", clip,
            "-vf", f"scale={self.W}:{self.H}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    def at(self, g):
        if self.i < 0 or g >= self.shots[self.i]["end"]:
            self.fade_from = self.last; self.i += 1; self._open(self.shots[self.i]); self.t0 = g
        buf = self.proc.stdout.read(self.fsz)
        if len(buf) < self.fsz: buf = self.last.tobytes() if self.last else bytes(self.fsz)
        img = Image.frombytes("RGB", (self.W, self.H), buf); self.last = img
        k = (g - self.t0) / (0.6 * self.fps)
        if self.fade_from is not None and k < 1: img = Image.blend(self.fade_from, img, max(0.0, k * k * (3 - 2 * k)))
        return img

if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "kind":      # python3 plates.py kind <ধরন> <আউট-ফোল্ডার>
        build_kind(a[2], a[1])
    elif a and a[0] == "build":
        o = {a[i]: a[i + 1] for i in range(len(a) - 1) if a[i].startswith("--")}
        build(a[1], o.get("--chrome"), o.get("--skill"))
