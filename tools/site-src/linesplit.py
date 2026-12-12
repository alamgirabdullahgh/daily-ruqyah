# পৃষ্ঠার ছবিকে লাইন-পট্টিতে কাটা (কালি-প্রোফাইল দিয়ে)। ব্যবহার: linesplit.py <ছবি-ফোল্ডার> <আউট-ফোল্ডার>
import sys, os, glob
from PIL import Image
import numpy as np
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
for f in sorted(glob.glob(src + '/*.jpg')):
    im = Image.open(f).convert('L'); a = np.array(im); thr = max(60, int(a.mean() * 0.72))
    ink = (a < thr).sum(axis=1); rows = ink > max(2, a.shape[1] * 0.004)
    bands, i, n = [], 0, len(rows)
    while i < n:
        if rows[i]:
            j = i
            while j < n and (rows[j] or (j + 1 < n and rows[j:j + 7].any())): j += 1
            if j - i >= 14: bands.append((i, j))
            i = j
        else: i += 1
    base = os.path.splitext(os.path.basename(f))[0]
    for k, (y0, y1) in enumerate(bands):
        pad = 8; c = im.crop((0, max(0, y0 - pad), im.width, min(im.height, y1 + pad)))
        c.save('%s/%s_L%02d.jpg' % (dst, base, k), quality=92)
    print(base, len(bands), 'lines')
