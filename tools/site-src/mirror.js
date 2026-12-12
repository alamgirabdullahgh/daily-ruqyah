// সাইটের আসল কাজ চালিয়ে ব্রাউজারে যত ফাইল নামে (HTML/JS/CSS/ওয়ার্কার/WASM/ফন্ট/ছবি) সব হুবহু রাখে।
// ব্যবহার: node mirror.js <pdf2jpg|ocr> <ইনপুট-ফাইল> <আউট-ফোল্ডার>
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [kind, input, out] = process.argv.slice(2); const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = kind === 'pdf2jpg' ? 'https://www.pdf2jpg.online/' : 'https://imagetotext.my/';
const seen = []; 
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true }); const p = await ctx.newPage();
  p.on('response', async r => { try {
    const u = new URL(r.url()); if (r.request().method() !== 'GET' || r.status() !== 200) return;
    if (!/pdf2jpg\.online$|imagetotext\.my$|cdnjs\.cloudflare\.com$|fonts\.(googleapis|gstatic)\.com$|cdn\.jsdelivr\.net$|unpkg\.com$/.test(u.hostname)) { seen.push('SKIP ' + r.url()); return; }
    let rel = u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname; if (/\.(woff2?|ttf|otf)$/.test(rel) === false && !path.extname(rel)) rel += '.html';
    const f = path.join(out, u.hostname, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, await r.body()); seen.push('OK ' + r.url() + ' -> ' + path.relative(out, f));
  } catch (e) { seen.push('ERR ' + r.url() + ' ' + e.message); } });
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  await p.setInputFiles('input[type=file]', input, { timeout: 30000 }); await sleep(4000);
  const btn = p.locator('button,a,[role=button],input[type=submit]').filter({ hasText: kind === 'pdf2jpg' ? /convert/i : /run ocr|convert|extract/i }).first();
  await btn.click({ timeout: 8000 }).catch(e => seen.push('NOCLICK ' + e.message));
  await sleep(40000);
  fs.writeFileSync(path.join(out, '_files.txt'), seen.join('\n')); fs.writeFileSync(path.join(out, '_final.html'), await p.content()); await p.screenshot({ path: path.join(out, '_after.png'), fullPage: true });
  await b.close(); console.log(seen.filter(s => s.startsWith('OK')).length, 'ফাইল');
})();
