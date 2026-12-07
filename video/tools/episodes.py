#!/usr/bin/env python3
"""ইউনিট (chNNN / chNNNpKK) জুড়ে ইউটিউবের লং পর্ব (৩০–৯০ মিনিট) ভাগ করে।
ব্যবহার: python3 video/tools/episodes.py <metas-ফোল্ডার> [--final]
  metas-ফোল্ডারে NAME.meta.json থাকতে হবে। ১ নং অধ্যায় থেকে ধারাবাহিক যতটুকু আছে ততটুকু নেওয়া হয়।
  --final না দিলে শেষের খোলা পর্ব বাদ থাকে (পরের অংশ এলে নিয়ম মেনে ঠিক হবে)।
আউটপুট: JSON [{"ep":1,"units":[...],"seconds":..,"chapters":[{"at":0,"ch":1,"title":..}]}]
নিয়ম: প্রতিটি পর্ব ৩০–৯০ মিনিট (লক্ষ্য ≈ ৬০); অধ্যায়-সীমানায় কাটা পছন্দ; কোনো ইউনিট ভাঙা হয় না।
"""
import glob, json, os, sys

MIN, TARGET, SOFT, MAX = 30 * 60, 60 * 60, 72 * 60, 88 * 60

def load(d):
    ms = {}
    for p in glob.glob(os.path.join(d, "*.meta.json")):
        m = json.load(open(p, encoding="utf-8")); ms[(m["ch"], m["part"])] = m
    out, ch = [], 1
    while True:
        k = (ch, 1)
        if k not in ms: break
        P = ms[k]["parts"]
        if not all((ch, i) in ms for i in range(1, P + 1)): break
        out += [ms[(ch, i)] for i in range(1, P + 1)]; ch += 1
    return out

def group(units, final):
    eps, cur, acc = [], [], 0.0
    for i, u in enumerate(units):
        cur.append(u); acc += u["seconds"]
        nxt = units[i + 1] if i + 1 < len(units) else None
        if nxt is None: break
        bound = nxt["part"] == 1                      # পরের ইউনিট নতুন অধ্যায়?
        over = acc + nxt["seconds"] > MAX
        if acc >= MIN and (over or (bound and acc >= TARGET) or acc >= SOFT):
            eps.append(cur); cur, acc = [], 0.0
    tail = cur
    if final and tail:
        if sum(u["seconds"] for u in tail) < MIN and eps:      # শেষ পর্ব খুব ছোট: আগেরটার সঙ্গে জুড়ি বা ভারসাম্য
            prev = eps.pop(); merged = prev + tail
            if sum(u["seconds"] for u in merged) <= 90 * 60: eps.append(merged)
            else:
                while sum(u["seconds"] for u in tail) < MIN and sum(u["seconds"] for u in prev) - prev[-1]["seconds"] >= MIN:
                    tail.insert(0, prev.pop())
                eps += [prev, tail]
        else: eps.append(tail)
    return eps

def describe(i, units):
    t, chs = 0.0, []
    for u in units:
        if u["part"] == 1: chs.append({"at": round(t, 1), "ch": u["ch"], "title": u["title"]})
        t += u["seconds"]
    return {"ep": i, "units": [u["name"] for u in units], "seconds": round(t, 1), "chapters": chs,
            "first_ch": units[0]["ch"], "last_ch": units[-1]["ch"]}

def main():
    final = "--final" in sys.argv
    units = load(sys.argv[1])
    eps = [describe(i, g) for i, g in enumerate(group(units, final), 1)]
    print(json.dumps(eps, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    main()
