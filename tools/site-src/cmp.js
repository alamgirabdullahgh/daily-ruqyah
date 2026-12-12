// সাইটের আসল ব্রাউজার-প্রবাহ: ফোল্ডারের প্রতিটি ফাইল আলাদা পাতায় imagetotext.my-তে দিয়ে ফল রাখে। ব্যবহার: node cmp.js <ফোল্ডার> <আউট.json>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = process.argv[2], outp = process.argv[3];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const res = {};
  for (const name of fs.readdirSync(dir).sort()) {
    const ctx = await b.newContext(); const p = await ctx.newPage();
    try {
      await p.goto('https://imagetotext.my/', { waitUntil: 'networkidle', timeout: 90000 });
      await p.setInputFiles('input[type=file]', path.join(dir, name));
      await sleep(2500);
      const l = p.locator('button,a,[role=button],input[type=submit]').filter({ hasText: /run ocr|convert|extract/i }).first();
      await l.click({ timeout: 8000 }).catch(e => console.log('click', name, e.message));
      let txt = '';
      for (let i = 0; i < 120; i++) {
        await sleep(2000);
        txt = await p.evaluate(() => [...document.querySelectorAll('textarea,[contenteditable=true],.result,#result,#output,.result-text')].map(e => (e.value || e.innerText || '').trim()).filter(s => s.length > 5).sort((a, c) => c.length - a.length)[0] || '');
        if (txt && i > 2) { await sleep(2500); break; }
      }
      res[name] = { text: txt };
    } catch (e) { res[name] = { text: '', err: String(e.message || e) }; }
    await ctx.close();
  }
  fs.writeFileSync(outp, JSON.stringify(res, null, 1));
  for (const [k, v] of Object.entries(res)) { const t = v.text || ''; console.log(k, 'len', t.length, 'latin', (t.match(/[A-Za-z]/g) || []).length, 'arabic', (t.match(/[؀-ۿ]/g) || []).length, 'bengali', (t.match(/[ঀ-৿]/g) || []).length); }
  await b.close();
})();
