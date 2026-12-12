#!/usr/bin/env python3
"""quran-chunks/a-র আরবি লেখা = মাসনুন রুকইয়াহর ১৫ লাইন হাফেজি মুসহাফের ইন্দো-পাক লেখা।
আয়াতের শব্দসংখ্যা আগের মতোই রাখা হয় (মার্ক, অডিও-কাট, অর্থ-মিলানো শব্দ-নম্বরে বাঁধা)।
ব্যবহার: python3 tools/build-indopak.py <data/quran-mushaf15-*.json যে ফোল্ডারে>"""
import json, glob, re, sys, difflib
src = sys.argv[1] if len(sys.argv) > 1 else "data"
L = {}
for f in glob.glob(src + "/quran-mushaf15-[0-9]*.json"): L.update(json.load(open(f)))
AR = re.compile(r"[\u0621-\u064A\u066E-\u06D3\u0671\uf658\uf666]")  # \uf658=وليتلطف, \uf666=ثلثى: একক গ্লিফে গোটা শব্দ
# আয়াত-শেষ/রুকূ/ওয়াকফ চিহ্ন বাদ (ওয়াকফ অ্যাপ নিজে quran-waqf.json থেকে দেখায়)
DROP = re.compile(r"[\u0614\u0615\u0617\u06d6-\u06dc\u06df\u06e0\uf500-\uf61e\uf631-\uf63d\uf63e\uf64c-\uf654\uf662\uf663\uf681\uf683-\uf693\uf697\uf699]")
words, ayahs, cur = [], [], []
for p in sorted(L, key=int):
    for ln in sorted(L[p], key=int):
        for w in L[p][ln]["t"].split():
            if not AR.search(w) and words: words[-1] += " " + w
            else: words.append(w)
for w in words:
    cur.append(w)
    if "\u06df" in w.replace("\u06ec\u06df", ""): ayahs.append(cur); cur = []
assert len(ayahs) == 6236 and not cur
skel = lambda t: re.sub(r"[^\u0628-\u063A\u0641-\u0646\u0647]", "", t.replace("\u06a9", "\u0643"))
i = 0; bad = []
for s in range(1, 115):
    path = f"data/quran-chunks/a/{s}.json"; old = json.load(open(path)); out = []
    for a, t in enumerate(old):
        o = t.split(" ")
        n = [re.sub(r"\s+", "", DROP.sub("", w)) for w in ayahs[i]]; i += 1
        if len(n) != len(o):
            bad.append((s, a + 1))
            while len(n) > len(o):  # ইন্দো-পাকে ভাঙা, আগের ডেটায় জোড়া (যেমন بَعْدَ مَا): ভাঙা-না-যায় ফাঁক দিয়ে জোড়া
                k = next(k for k in range(len(o)) if skel(n[k]) != skel(o[k]))
                n[k:k + 2] = [n[k] + "\u00a0" + n[k + 1]]
        assert len(n) == len(o) and all(n), (s, a + 1, n, o)
        out.append(" ".join(n))
    json.dump(out, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
print("অমিল ঠিক করা আয়াত:", bad)
