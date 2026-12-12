// imagetotext.my কীভাবে চলে তা দেখার প্রোব: HTML/JS নামায়, Worker-এর বার্তা (ভাষা, সেটিং) লগ করে, টেস্ট ছবি দিয়ে ফল রাখে।
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = 'site-src-out'; fs.mkdirSync(OUT + '/files', { recursive: true });
const img = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
  const reqs = [];
  await p.addInitScript(() => {
    window.__wlog = [];
    const safe = (v, d = 0) => { try {
      if (v == null || typeof v === 'number' || typeof v === 'boolean') return v;
      if (typeof v === 'string') return v.length > 300 ? v.slice(0, 300) + '…(' + v.length + ')' : v;
      if (v instanceof ArrayBuffer) return 'ArrayBuffer(' + v.byteLength + ')';
      if (ArrayBuffer.isView(v)) return 'View(' + v.byteLength + ')';
      if (v instanceof Blob) return 'Blob(' + v.size + ',' + v.type + ')';
      if (typeof ImageData !== 'undefined' && v instanceof ImageData) return 'ImageData(' + v.width + 'x' + v.height + ')';
      if (d > 4) return '…';
      if (Array.isArray(v)) return v.slice(0, 20).map(x => safe(x, d + 1));
      if (typeof v === 'object') { const o = {}; for (const k of Object.keys(v).slice(0, 40)) o[k] = safe(v[k], d + 1); return o; }
      return String(v);
    } catch (e) { return 'ERR'; } };
    const OW = window.Worker;
    window.Worker = function (url, o) { window.__wlog.push({ t: 'new Worker', url: String(url), o: safe(o) }); const w = new OW(url, o);
      const op = w.postMessage.bind(w); w.postMessage = function (m, tr) { window.__wlog.push({ t: 'post', m: safe(m) }); return op(m, tr); }; return w; };
    window.Worker.prototype = OW.prototype;
    const oc = HTMLCanvasElement.prototype.toBlob; 
    const og = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function () { if (this.width * this.height > 10000) window.__wlog.push({ t: 'canvas', w: this.width, h: this.height }); return og.apply(this, arguments); };
  });
  p.on('request', r => reqs.push(r.method() + ' ' + r.url()));
  p.on('response', async r => { try {
    const u = r.url(), ct = r.headers()['content-type'] || '';
    if (/ocr\.php/.test(u)) { try { reqs.push('  API ' + r.status() + ' ' + u.slice(0,160) + ' => ' + (await r.text()).slice(0,600)); } catch(e){} return; }
    if (/traineddata|\.wasm/.test(u)) { reqs.push('  size ' + (r.headers()['content-length'] || '?') + ' ' + u.slice(0, 120)); return; }
    if (/javascript|html|css|json/.test(ct) || /\.js(\?|$)/.test(u)) {
      const body = await r.body(); const n = u.replace(/^https?:\/\//, '').replace(/[^\w.\-]+/g, '_').slice(0, 120);
      fs.writeFileSync(path.join(OUT, 'files', n), body);
    } } catch (e) {} });
  await p.goto('https://imagetotext.my/', { waitUntil: 'networkidle', timeout: 90000 }).catch(e => console.log('goto', e.message));
  fs.writeFileSync(OUT + '/page.html', await p.content());
  await p.screenshot({ path: OUT + '/shot-1.png', fullPage: true });
  if (img) {
    await p.setInputFiles('input[type=file]', img);
    await sleep(2000);
    const l = p.locator('button,a,[role=button],input[type=submit]').filter({ hasText: /run ocr|convert|extract/i }).first();
    await l.click({ timeout: 8000 }).catch(e => console.log('click', e.message));
    let txt = '';
    for (let i = 0; i < 90 && !txt; i++) { await sleep(2000);
      txt = await p.evaluate(() => [...document.querySelectorAll('textarea,[contenteditable=true],.result,#result,#output')].map(e => (e.value || e.innerText || '').trim()).filter(s => s.length > 5).sort((a, b) => b.length - a.length)[0] || ''); }
    fs.writeFileSync(OUT + '/result.txt', txt);
    await p.screenshot({ path: OUT + '/shot-2.png', fullPage: true });
  }
  fs.writeFileSync(OUT + '/worker-log.json', JSON.stringify(await p.evaluate(() => window.__wlog), null, 1));
  fs.writeFileSync(OUT + '/requests.txt', reqs.join('\n'));
  await b.close();
})();
