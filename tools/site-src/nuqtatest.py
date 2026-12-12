# Nuqta-0.8B পরীক্ষা: পুরো মিশ্র পৃষ্ঠা বনাম লাইন ধরে; মানদণ্ড = Gemini-র পাঠ (শুধু আরবি অক্ষর, হরকত বাদে)। ব্যবহার: nuqtatest.py <পৃষ্ঠা-ফোল্ডার> <লাইন-ফোল্ডার> <gem.json> <আউট.json>
import sys, os, re, json, glob, time, unicodedata
from nuqta import OCR
pages, lines, gem, out = sys.argv[1:5]
REF = json.load(open(gem, encoding='utf8'))
def ar(s): return ''.join(c for c in unicodedata.normalize('NFC', s) if '\u0600' <= c <= '\u06FF' and not re.match(r'[\u064B-\u0652\u0670]', c))
def lev(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        c = [i]
        for j, y in enumerate(b, 1): c.append(min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x != y)))
        p = c
    return p[-1]
ocr = OCR('nuqta-0.8b'); res = {}
def rd(f):
    try: return ocr.read(f).text
    except Exception as e: return 'ERR ' + str(e)[:100]
for tag, files in (('page', sorted(glob.glob(pages + '/*.jpg'))[:2]), ('line', None)):
    t0 = time.time(); E = N = O = 0
    for pf in sorted(glob.glob(pages + '/*.jpg'))[:2]:
        k = os.path.basename(pf)[:-4]; ref = ar(REF['gemini-3.1-flash-lite|' + k + '.jpg']['text'])
        if tag == 'page': txt = rd(pf)
        else: txt = '\n'.join(rd(lf) for lf in sorted(glob.glob(lines + '/' + k.replace('p-', 'p-') + '_L*.jpg')))
        res[tag + '|' + k] = txt; a = ar(txt); E += lev(ref, a); N += len(ref); O += len(a)
        print(tag, k, 'ref', len(ref), 'out', len(a), 'secs', round(time.time() - t0), flush=True)
    print('RESULT', tag, 'আরবি-ত্রুটি %.1f%%' % (100 * E / N), 'রেফ-অক্ষর', N, 'আউটপুট-অক্ষর', O, round(time.time() - t0), 's', flush=True)
json.dump(res, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
