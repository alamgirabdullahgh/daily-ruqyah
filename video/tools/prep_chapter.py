#!/usr/bin/env python3
"""novel/prose/NNN.md থেকে ভিডিওর দৃশ্য-ফাইল video/scripts/chNNN.json বানায়।
- text  = পর্দায় যা লেখা থাকবে (আয়াত নম্বরসহ)
- speak = কণ্ঠ যা পড়বে (আয়াত নম্বর বাদ, শুধু বাংলা)
- reels = রিলসের জন্য বাছা দৃশ্য-আইডির তালিকা (সবচেয়ে আকর্ষণীয় অংশ)
ব্যবহার: python3 video/tools/prep_chapter.py <অধ্যায়-নং> [আউটপুট-ফোল্ডার]
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BN = "০১২৩৪৫৬৭৮৯"

def bn(n): return "".join(BN[int(c)] for c in str(n))

def title_of(n):
    pre = bn(n) + ". "
    for l in open(os.path.join(ROOT, "quran_events_minified.md"), encoding="utf-8"):
        if l.startswith(pre):
            return l[len(pre):].split(" — ")[0].strip()
    return f"ঘটনা {bn(n)}"

REF = re.compile(r"\s*\((?=[^()]*[০-৯]\s*[:ঃ]\s*[০-৯])[^()]*\)")

def clean_common(s):
    s = s.replace("[", "").replace("]", "").replace("\\", "")
    s = re.sub(r"\s+", " ", s).strip()
    return s

def to_speak(s):
    s = REF.sub("", s)
    s = clean_common(s)
    s = re.sub(r"\s+([,;।?!])", r"\1", s)
    s = re.sub(r"\(\s*\)", "", s)
    return s.strip()

def sentences(txt):
    pat = re.compile(r"[^।?!]*?[।?!](?:[\"”’]|\s*\([^)]*\))*(?=\s|$)")
    out, pos = [], 0
    for m in pat.finditer(txt):
        if m.group(0).strip(): out.append(m.group(0).strip())
        pos = m.end()
    rest = txt[pos:].strip()
    if rest: out.append(rest)
    return out

def split_long(s, limit=230):
    if len(to_speak(s)) <= limit: return [s]
    parts, cur = [], ""
    for piece in re.split(r"(?<=[,;])\s+", s):
        if cur and len(to_speak(cur + " " + piece)) > limit:
            parts.append(cur); cur = piece
        else:
            cur = (cur + " " + piece).strip()
    if cur: parts.append(cur)
    return parts

def make_scenes(raw):
    paras = [p for p in re.split(r"\n\s*\n", raw) if p.strip()]
    units = []
    for p in paras:
        for s in sentences(p.replace("\n", " ")):
            units += split_long(s)
    scenes, cur = [], ""
    for u in units:
        cand = (cur + " " + u).strip()
        if cur and len(to_speak(cand)) > 170:
            scenes.append(cur); cur = u
        else:
            cur = cand
        if len(to_speak(cur)) >= 110:
            scenes.append(cur); cur = ""
    if cur:
        if scenes and len(to_speak(cur)) < 50: scenes[-1] += " " + cur
        else: scenes.append(cur)
    return scenes

STYLES = [
    ("fire", ["জাহান্নাম", "দোজখ", "আগুন", "নমরূদ", "ইবলিস", "শয়তান", "আযাব", "শাস্তি"]),
    ("paradise", ["জান্নাত", "বেহেশত", "নিয়ামত"]),
    ("sea", ["সমুদ্র", "সাগর", "নূহ", "প্লাবন", "নৌকা", "ইউনুস", "মাছ", "লোহিত", "নদ"]),
    ("night", ["রাত", "মিরাজ", "তারা", "আসমান", "আরশ", "ফেরেশতা", "জিন", "ওহী", "চাঁদ", "সৃষ্টি", "কিয়ামত"]),
]
def style_of(title, n):
    for name, keys in STYLES:
        if any(k in title for k in keys): return name
    return "desert"

HOOKS = ["\"", "”", "?", "আল্লাহ", "ফেরাউন", "আগুন", "ধ্বংস", "মৃত্যু", "জান্নাত", "জাহান্নাম", "অলৌকিক",
         "স্বপ্ন", "সাগর", "পাহাড়", "বজ্র", "প্লাবন", "ফেরেশতা", "ইবলিস", "শয়তান", "নিদর্শন", "হঠাৎ", "অবশেষে",
         "কিন্তু", "তখন", "ভয়", "কাঁদ", "সেজদা", "দোয়া", "রহম"]

def score(speak):
    sc = sum(2 for k in HOOKS if k in speak)
    if 60 <= len(speak) <= 190: sc += 2
    return sc

def pick_reels(scenes, max_reels=2, lo=18, hi=48):
    """ধারাবাহিক দৃশ্য-জানালা, ২৫–৪৫ সেকেন্ড (≈ ১৪ অক্ষর/সেকেন্ড ধরে), সর্বোচ্চ স্কোর"""
    n = len(scenes)
    if n < 6: return []
    cps = 14.0
    wins = []
    for i in range(n):
        tot, sc = 0, 0
        for j in range(i, n):
            tot += len(scenes[j]["speak"]) / cps + 0.4
            sc += score(scenes[j]["speak"])
            if tot > hi: break
            if tot >= lo: wins.append((sc / (j - i + 1) + 0.01 * sc, i, j))
    wins.sort(reverse=True)
    used, out = set(), []
    for _, i, j in wins:
        r = set(range(i, j + 1))
        if r & used: continue
        out.append([scenes[k]["id"] for k in range(i, j + 1)]); used |= r
        if len(out) >= max_reels: break
    return out

def main():
    n = int(sys.argv[1])
    out_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "video/scripts")
    raw = open(os.path.join(ROOT, f"novel/prose/{n:03d}.md"), encoding="utf-8").read()
    title = title_of(n)
    scenes = [{"id": f"s{i + 1:03d}", "text": clean_common(t), "speak": to_speak(t)} for i, t in enumerate(make_scenes(raw))]
    scenes = [s for s in scenes if s["speak"]]
    data = {"n": n, "title": title, "style": style_of(title, n),
            "intro": {"id": "t00", "text": title, "speak": title},
            "scenes": scenes, "reels": pick_reels(scenes)}
    os.makedirs(out_dir, exist_ok=True)
    p = os.path.join(out_dir, f"ch{n:03d}.json")
    json.dump(data, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    chars = sum(len(s["speak"]) for s in scenes)
    print(f"{p}: {title} | দৃশ্য {len(scenes)} | পড়ার অক্ষর {chars} (~{chars / 14 / 60:.1f} মিনিট) | স্টাইল {data['style']} | রিলস {len(data['reels'])}")

if __name__ == "__main__":
    main()
