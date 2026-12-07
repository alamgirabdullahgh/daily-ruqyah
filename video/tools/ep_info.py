#!/usr/bin/env python3
"""পর্বের ইউটিউব শিরোনাম + বিবরণ (অধ্যায়-সময়সহ) লেখে। ব্যবহার: ep_info.py <ep.json> <আউটপুট.txt>"""
import json, sys
BN = "০১২৩৪৫৬৭৮৯"
bn = lambda n: "".join(BN[int(c)] for c in str(n))
def ts(s):
    s = int(s); h, m, x = s // 3600, s % 3600 // 60, s % 60
    return f"{h}:{m:02d}:{x:02d}" if h else f"{m:02d}:{x:02d}"
e = json.load(open(sys.argv[1], encoding="utf-8"))
a, b = e["first_ch"], e["last_ch"]
rng = f"ঘটনা {bn(a)}" if a == b else f"ঘটনা {bn(a)}–{bn(b)}"
L = [f"শিরোনাম: কুরআনের ঘটনা, পর্ব {bn(e['ep'])} | {rng}", "", "বিবরণ:",
     "কুরআনে বর্ণিত ঘটনাগুলো সৃষ্টির শুরু থেকে জান্নাত পর্যন্ত ধারাবাহিকভাবে, আয়াতের রেফারেন্সসহ।", "", "সময়-সূচি:"]
ch = [c for c in e["chapters"]]
keep = []
for i, c in enumerate(ch):
    nxt = ch[i + 1]["at"] if i + 1 < len(ch) else e["seconds"]
    if not keep or nxt - c["at"] >= 10 or i == 0: keep.append(c)   # ইউটিউব: প্রতিটি অধ্যায় ≥১০ সেকেন্ড
keep[0] = dict(keep[0], at=0)
for c in keep: L.append(f"{ts(c['at'])} ঘটনা {bn(c['ch'])}: {c['title']}")
open(sys.argv[2], "w", encoding="utf-8").write("\n".join(L) + "\n")
