// PDF -> pdf2jpg.online (JPG) -> imagetotext.my (পৃষ্ঠার ক্রমে) -> output/<নাম>.txt
// ব্যবহার: node tools/web-ocr/run.js বই.pdf "বইয়ের নাম"
// ⚠ ওই দুই সাইটের বোতাম/কাঠামো না দেখে লেখা। ব্যর্থ হলে work-web/<নাম>/ এর স্ক্রিনশট ও লগ (artifact) দেখে ঠিক করতে হবে।
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [pdf, name] = process.argv.slice(2);
if (!pdf || !name) { console.error('ব্যবহার: run.js বই.pdf "নাম"'); process.exit(2); }
const safe = name.replace(/[\/\\:*?"<>|]/g, '_');
const W = path.join('work-web', safe), IMG = path.join(W, 'img'), TXT = path.join(W, 'txt');
fs.mkdirSync(IMG, { recursive: true }); fs.mkdirSync(TXT, { recursive: true });
const nat = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
async function shot(p, t) { await p.screenshot({ path: path.join(W, 'shot-' + t + '.png'), fullPage: true }).catch(() => {}); }
async function dump(p, t) {
  const d = await p.evaluate(() => ({
    url: location.href,
    inputs: [...document.querySelectorAll('input,textarea')].map(e => e.tagName + ':' + (e.type || '') + ':' + (e.name || e.id || '')),
    buttons: [...document.querySelectorAll('button,a,[role=button]')].map(e => (e.innerText || '').trim().slice(0, 40)).filter(Boolean).slice(0, 40),
    captcha: !!document.querySelector('iframe[src*="recaptcha"],iframe[src*="hcaptcha"],iframe[src*="turnstile"],.g-recaptcha,.cf-turnstile')
  })).catch(e => ({ err: String(e) }));
  fs.writeFileSync(path.join(W, 'dom-' + t + '.json'), JSON.stringify(d, null, 1));
  log('DOM', t, JSON.stringify(d).slice(0, 600));
}
async function clickIf(p, re, ms = 4000) {
  const l = p.locator('button,a,[role=button],input[type=submit]').filter({ hasText: re }).first();
  try { await l.waitFor({ state: 'visible', timeout: ms }); await l.click(); return true; } catch { return false; }
}

async function pdfToJpg(browser) {
  if (fs.readdirSync(IMG).some(f => /\.jpe?g$/i.test(f))) { log('ছবি আগেই আছে, ধাপ ১ বাদ'); return; }
  const ctx = await browser.newContext({ acceptDownloads: true }), p = await ctx.newPage();
  try {
    log('ধাপ ১: pdf2jpg.online');
    await p.goto('https://www.pdf2jpg.online/', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await dump(p, '1a');
    await p.setInputFiles('input[type=file]', pdf, { timeout: 30000 });
    await sleep(3000); await clickIf(p, /convert|start|upload/i, 5000);
    // রূপান্তর শেষে Download বোতাম/লিংক আসার অপেক্ষা (সর্বোচ্চ ১০ মিনিট)
    const dl = p.locator('a,button').filter({ hasText: /download/i }).first();
    await dl.waitFor({ state: 'visible', timeout: 600000 });
    await shot(p, '1b'); await dump(p, '1b');
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), dl.click()]);
    const f = path.join(IMG, d.suggestedFilename()); await d.saveAs(f);
    if (/\.zip$/i.test(f)) cp.execSync(`unzip -o -j "${f}" -d "${IMG}"`, { stdio: 'inherit' });
  } catch (e) { await shot(p, '1-fail'); await dump(p, '1-fail'); throw e; }
  finally { await ctx.close(); }
  const n = fs.readdirSync(IMG).filter(f => /\.jpe?g$/i.test(f)).length;
  if (!n) throw new Error('JPG পাওয়া যায়নি');
  log('JPG সংখ্যা:', n);
}

async function ocrOne(browser, img, out) {
  for (let t = 1; t <= 3; t++) {
    const ctx = await browser.newContext(), p = await ctx.newPage();
    try {
      await p.goto('https://imagetotext.my/', { waitUntil: 'domcontentloaded', timeout: 90000 });
      if (t === 1 && !fs.existsSync(path.join(W, 'dom-2a.json'))) await dump(p, '2a');
      await p.setInputFiles('input[type=file]', img, { timeout: 30000 });
      await sleep(2000); await clickIf(p, /convert|extract|submit|get text|start/i, 8000);
      let txt = '';
      for (let i = 0; i < 60 && !txt; i++) {           // সর্বোচ্চ ~২ মিনিট
        await sleep(2000);
        txt = await p.evaluate(() => {
          const c = [...document.querySelectorAll('textarea,[contenteditable=true],.result,#result,#output')]
            .map(e => (e.value || e.innerText || '').trim()).filter(s => s.length > 5);
          return c.sort((a, b) => b.length - a.length)[0] || '';
        });
      }
      if (!txt) { await shot(p, 'ocr-' + path.basename(img) + '-' + t); await dump(p, '2-fail-' + t); throw new Error('টেক্সট আসেনি'); }
      fs.writeFileSync(out, txt + '\n'); await ctx.close(); return;
    } catch (e) { log('✗', path.basename(img), 'চেষ্টা', t, String(e.message).slice(0, 120)); await ctx.close(); await sleep(5000); }
  }
  throw new Error('৩ বার চেষ্টাতেও ব্যর্থ: ' + img);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await pdfToJpg(browser);
    const imgs = fs.readdirSync(IMG).filter(f => /\.jpe?g$/i.test(f)).sort(nat);   // পৃষ্ঠার ক্রম
    log('ধাপ ২: imagetotext.my, পৃষ্ঠা', imgs.length);
    for (let i = 0; i < imgs.length; i++) {
      const out = path.join(TXT, String(i + 1).padStart(4, '0') + '.txt');
      if (fs.existsSync(out)) continue;                                              // আবার চালালে বাকি থেকে
      await ocrOne(browser, path.join(IMG, imgs[i]), out); log('✓ পৃষ্ঠা', i + 1, '/', imgs.length);
      await sleep(1500);
    }
    const all = fs.readdirSync(TXT).sort(nat).map(f => fs.readFileSync(path.join(TXT, f), 'utf8').trim()).join('\n\n');
    fs.mkdirSync('output', { recursive: true });
    fs.writeFileSync(path.join('output', safe + '.txt'), all + '\n');
    log('✅ output/' + safe + '.txt');
  } finally { await browser.close(); }
})().catch(e => { console.error('✗', e.message); process.exit(1); });
