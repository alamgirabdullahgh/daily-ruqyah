# একই পৃষ্ঠা ভিন্ন মাপে/মানে imagetotext.my-তে পাঠিয়ে আরবি কোথায় ইংরেজি হয়ে যায় তা মেলানো। ব্যবহার: restest.py <ছবির ফোল্ডার> <আউট.json>
import sys, os, json, time, re, glob, concurrent.futures as cf, requests
B = 'https://imagetotext.my'
EX = json.loads(os.environ.get('EXTRA') or '{}')
UA = 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36'
def ocr(path):
    s = requests.Session(); s.headers.update({'User-Agent': UA, 'Origin': B, 'Referer': B + '/'})
    s.get(B + '/', timeout=30)
    for attempt in range(3):
        try:
            r = s.post(B + '/api/ocr.php?op=upload', data=dict({'file_name': os.path.basename(path)}, **EX), timeout=30).json()
            up, key = r.get('upload_url') or r.get('presigned_url'), r.get('file_key') or r.get('key')
            ct = 'image/png' if path.endswith('.png') else 'image/jpeg'
            pr = requests.put(up, data=open(path, 'rb').read(), headers={'Content-Type': r.get('content_type', ct)}, timeout=90)
            assert pr.status_code < 300, pr.status_code
            t = s.post(B + '/api/ocr.php?op=create-task', data=dict({'file_key': key}, **EX), timeout=45).json()
            fid = str(t.get('file_id', key)); t0 = time.time()
            while time.time() - t0 < 300:
                time.sleep(2)
                j = s.get(B + '/api/ocr.php', params={'op': 'status', 'action': 'check_task_status', 'file_id': fid, 'filename': key}, timeout=30).json()
                d = j.get('data') or j
                st = str(d.get('status', '')).lower()
                if st == 'completed':
                    RAW[os.path.basename(path)] = j
                    rr = d.get('result') if isinstance(d.get('result'), dict) else d
                    return rr.get('ocr_text') or rr.get('text') or ''
                if 'fail' in st or 'error' in st: break
        except Exception as e:
            time.sleep(3)
    return ''
RAW = {}
files = sorted(glob.glob(sys.argv[1] + '/*.*'))
out = {}
with cf.ThreadPoolExecutor(10) as ex:
    for f, t in zip(files, ex.map(ocr, files)): out[os.path.basename(f)] = t
json.dump(out, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=1)
json.dump(RAW, open(sys.argv[2].replace('.json','_raw.json'), 'w', encoding='utf8'), ensure_ascii=False)
def cnt(t, rx): return len(re.findall(rx, t))
rows = {}
for k, t in out.items():
    tag = '_'.join(k.split('_')[:2]).split('_L')[0] + os.environ.get('TAGSUF',''); r = rows.setdefault(tag, [0, 0, 0, 0])
    r[0] += cnt(t, r'[A-Za-z]'); r[1] += cnt(t, r'[\u0600-\u06FF]'); r[2] += cnt(t, r'[\u0980-\u09FF]'); r[3] += 1
for tag, r in sorted(rows.items()): print(tag, 'pages', r[3], 'latin', r[0], 'arabic', r[1], 'bengali', r[2])
