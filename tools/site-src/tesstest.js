// ফোনের ইঞ্জিন (tesseract.js) উন্নতির পরীক্ষা: Gemini-র পাঠকে মানদণ্ড ধরে আরবি/বাংলা অক্ষর-ত্রুটির হার (CER) মাপা
const { createWorker } = require('tesseract.js'); const sharp = require('sharp'); const fs = require('fs'), path = require('path');
const dir = process.argv[2], refFile = process.argv[3], outFile = process.argv[4];
const REF = JSON.parse(fs.readFileSync(refFile, 'utf8'));
const AR = /[\u0600-\u06FF]/, BN = /[\u0980-\u09FF]/;
function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) { let c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
const base = s => [...s.normalize('NFC').replace(/[\u064B-\u0652\u0670\u200c\u200d\u200e\u200f]/g, '')]; // হরকত বাদ দিয়ে মূল হরফ
const pick = (s, rx) => base(s).filter(c => rx.test(c)).join('');
async function prep(f, mode) {
  let s = sharp(f).greyscale();
  if (mode === 'raw') return s.png().toBuffer();
  const m = await s.metadata(); s = sharp(f).greyscale().resize({ width: Math.max(m.width, 2400) }).normalise().sharpen();
  return s.threshold(165).png().toBuffer(); }
async function lines(buf) { const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true }); const W = info.width, H = info.height, rows = [];
  for (let y = 0; y < H; y++) { let k = 0; for (let x = 0; x < W; x++) if (data[y * W + x] < 128) k++; rows.push(k > W * 0.004); }
  const out = []; let i = 0; while (i < H) { if (rows[i]) { let j = i; while (j < H && (rows[j] || rows.slice(j, j + 9).some(Boolean))) j++; if (j - i >= 16) out.push([Math.max(0, i - 8), Math.min(H, j + 8)]); i = j; } else i++; } return { out, W, H }; }
(async () => {
  const files = fs.readdirSync(dir).filter(f => /\.jpg$/.test(f)).sort(), res = {};
  const mkw = async (langs, lp) => createWorker(langs, 1, lp ? { langPath: lp } : {});
  const V = { A_raw: ['raw', null, false], B_clean: ['clean', null, false], C_lines: ['clean', null, true], D_best_lines: ['clean', 'https://tessdata.projectnaptha.com/4.0.0_best', true] };
  for (const [name, [mode, lp, byLine]] of Object.entries(V)) {
    let w; try { w = await mkw(['ben', 'ara', 'eng'], lp); } catch (e) { console.log(name, 'ইঞ্জিন তৈরি হয়নি', e.message); continue; }
    let ea = 0, na = 0, eb = 0, nb = 0, t0 = Date.now();
    for (const f of files) {
      const ref = REF['gemini-3.1-flash-lite|' + f.replace('.jpg', '') + '.jpg'] || REF['gemini-3.1-flash-lite|' + f]; if (!ref) continue;
      const buf = await prep(path.join(dir, f), mode); let text = '';
      if (byLine) { const { out, W } = await lines(buf); await w.setParameters({ tessedit_pageseg_mode: '7' });
        for (const [y0, y1] of out) { const c = await sharp(buf).extract({ left: 0, top: y0, width: W, height: y1 - y0 }).png().toBuffer(); const r = await w.recognize(c); text += r.data.text.trim() + '\n'; } }
      else { await w.setParameters({ tessedit_pageseg_mode: '3' }); text = (await w.recognize(buf)).data.text; }
      const ra = pick(ref.text, AR), ta = pick(text, AR), rb = pick(ref.text, BN), tb = pick(text, BN);
      ea += lev(ra, ta); na += ra.length; eb += lev(rb, tb); nb += rb.length; res[name + '|' + f] = text; }
    console.log(name, 'আরবি-ত্রুটি', (100 * ea / na).toFixed(1) + '%', 'বাংলা-ত্রুটি', (100 * eb / nb).toFixed(1) + '%', Math.round((Date.now() - t0) / 1000) + 's'); await w.terminate(); }
  fs.writeFileSync(outFile, JSON.stringify(res, null, 1));
})();
