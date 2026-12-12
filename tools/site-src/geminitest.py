# Gemini দৃষ্টি-OCR পরীক্ষা: পৃষ্ঠার ছবি → লেখা (আরবি হরকতসহ)। ব্যবহার: geminitest.py <ছবির ফোল্ডার> <আউট.json>
import sys, os, json, glob, base64, time, re, requests
KEY = os.environ['GEMINI_API_KEY']
PROMPT = ('এই পৃষ্ঠার ছবির সব লেখা হুবহু লেখায় তোলো (OCR)। আরবি অংশ হরকতসহ আরবি হরফেই লেখো, বাংলা বাংলায়, ইংরেজি ইংরেজিতে; '
          'কোনো ব্যাখ্যা, অনুবাদ বা সংশোধন যোগ কোরো না; পৃষ্ঠার ক্রম ও লাইন যেমন, তেমন রাখো।')
out = {}
ms = [m['name'].split('/')[-1] for m in requests.get('https://generativelanguage.googleapis.com/v1beta/models', params={'key': KEY, 'pageSize': 200}, timeout=60).json().get('models', []) if 'generateContent' in m.get('supportedGenerationMethods', [])]
print('MODELS', [m for m in ms if 'flash' in m or 'lite' in m][:40])
pick = [m for m in ms if re.match(r'gemini-3(\.\d+)?-flash(-lite)?$', m)] or [m for m in ms if 'flash' in m and 'preview' not in m][:2]
print('PICK', pick)
for model in pick[:3]:
    for f in sorted(glob.glob(sys.argv[1] + '/*.jpg')):
        b = base64.b64encode(open(f, 'rb').read()).decode()
        body = {'contents': [{'parts': [{'inline_data': {'mime_type': 'image/jpeg', 'data': b}}, {'text': PROMPT}]}],
                'generationConfig': {'temperature': 0}}
        t0 = time.time(); txt = ''
        for k in range(3):
            r = requests.post('https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent' % model, params={'key': KEY}, json=body, timeout=120)
            if r.status_code == 200:
                try: txt = r.json()['candidates'][0]['content']['parts'][0]['text']
                except Exception: txt = 'ERR ' + r.text[:200]
                break
            txt = 'HTTP %d %s' % (r.status_code, re.sub(KEY, '***', r.text[:200])); time.sleep(5)
        out[model + '|' + os.path.basename(f)] = {'secs': round(time.time() - t0, 1), 'text': txt}
        print(model, os.path.basename(f), round(time.time() - t0, 1), 's', len(txt), 'chars', 'latin', len(re.findall(r'[A-Za-z]', txt)), 'arabic', len(re.findall(r'[\u0600-\u06FF]', txt)))
json.dump(out, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=1)
