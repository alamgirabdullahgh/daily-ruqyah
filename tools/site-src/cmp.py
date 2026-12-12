# সাইটের ব্রাউজার-প্রবাহ বনাম অ্যাপের মতো API-প্রবাহ: একই পৃষ্ঠার ভিন্ন রূপ পাঠিয়ে ফল মেলানো।
# ব্যবহার: cmp.py <ফোল্ডার> <আউট.json> [parallel]   (ফোল্ডারের প্রতিটি ফাইল একটা করে ছবি/PDF)
import sys, os, json, time, re, glob, concurrent.futures as cf, requests
B = 'https://imagetotext.my'
UA = 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
CT = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.pdf': 'application/pdf'}

SH = None
def newsess():
    s = requests.Session(); s.headers.update({'User-Agent': UA, 'Origin': B, 'Referer': B + '/', 'Accept': 'application/json, text/plain, */*'})
    s.get(B + '/', timeout=30); return s
def ocr(path):
    s = SH or newsess()
    for attempt in range(3):
        try:
            r = s.post(B + '/api/ocr.php?op=upload', data={'file_name': os.path.basename(path)}, timeout=30).json()
            up, key = r.get('upload_url') or r.get('presigned_url'), r.get('file_key') or r.get('key')
            ct = r.get('content_type') or CT.get(os.path.splitext(path)[1].lower(), 'application/octet-stream')
            pr = requests.put(up, data=open(path, 'rb').read(), headers={'Content-Type': ct}, timeout=90)
            assert pr.status_code < 300, pr.status_code
            t = s.post(B + '/api/ocr.php?op=create-task', data={'file_key': key}, timeout=45).json()
            fid = str(t.get('file_id', key)); t0 = time.time()
            while time.time() - t0 < 300:
                time.sleep(2)
                j = s.get(B + '/api/ocr.php', params={'op': 'status', 'action': 'check_task_status', 'file_id': fid, 'filename': key}, timeout=30).json()
                d = j.get('data') or j
                st = str(d.get('status', '')).lower()
                if st == 'completed':
                    rr = d.get('result') if isinstance(d.get('result'), dict) else d
                    return {'text': rr.get('ocr_text') or rr.get('text') or '', 'mode': d.get('ocr_mode'), 'ct': ct}
                if 'fail' in st or 'error' in st: break
        except Exception as e:
            time.sleep(3)
    return {'text': '', 'mode': None, 'ct': None}

if __name__ == '__main__':
    files = sorted(glob.glob(sys.argv[1] + '/*.*'))
    mode = sys.argv[3] if len(sys.argv) > 3 else 'seq'   # seq | parallel (আলাদা সেশন) | shared (এক সেশন, সব একসাথে) | shared5 (এক সেশন, ৫টা)
    if mode.startswith('shared'): SH = newsess()
    out = {}
    if mode != 'seq':
        with cf.ThreadPoolExecutor(5 if mode == 'shared5' else len(files)) as ex:
            for f, t in zip(files, ex.map(ocr, files)): out[os.path.basename(f)] = t
    else:
        for f in files: out[os.path.basename(f)] = ocr(f)
    json.dump(out, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    for k, v in out.items():
        t = v['text']
        print(k, 'mode', v['mode'], 'len', len(t), 'latin', len(re.findall(r'[A-Za-z]', t)), 'arabic', len(re.findall(r'[؀-ۿ]', t)), 'bengali', len(re.findall(r'[ঀ-৿]', t)))
