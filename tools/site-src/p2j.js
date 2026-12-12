// pdf2jpg.online: কোড নামায় + আসল রূপান্তর চালিয়ে JPG রাখে (ব্যবহার: node p2j.js <pdf> <আউট-ফোল্ডার>)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process');
const pdf = process.argv[2], out = process.argv[3]; fs.mkdirSync(out + '/src', { recursive: true }); fs.mkdirSync(out + '/jpg', { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true }); const p = await ctx.newPage(); let n = 0;
  p.on('response', async r => { try { const u = r.url(), ct = r.headers()['content-type'] || ''; if (/pdf2jpg/.test(u) && /javascript|html|json/.test(ct)) fs.writeFileSync(`${out}/src/${n++}_${u.split('/').pop().split('?')[0] || 'index'}.txt`, '// ' + u + '\n' + await r.text()); } catch {} });
  await p.goto('https://www.pdf2jpg.online/', { waitUntil: 'networkidle', timeout: 90000 });
  await p.setInputFiles('input[type=file]', pdf, { timeout: 30000 }); await sleep(4000);
  fs.writeFileSync(out + '/page-after-upload.txt', await p.evaluate(() => document.body.innerText + '\n--- controls ---\n' + [...document.querySelectorAll('select,input,button')].map(e => `${e.tagName} ${e.type || ''} id=${e.id} name=${e.name} val=${e.value} text=${(e.innerText || '').slice(0, 40)} opts=${e.tagName === 'SELECT' ? [...e.options].map(o => o.value + ':' + o.text).join('|') : ''}`).join('\n')));
  const l = p.locator('button,a,[role=button]').filter({ hasText: /convert|start|upload/i }).first(); await l.click({ timeout: 6000 }).catch(() => {});
  const dl = p.locator('a,button').filter({ hasText: /download/i }).first(); await dl.waitFor({ state: 'visible', timeout: 180000 });
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), dl.click()]);
  const f = path.join(out, 'jpg', d.suggestedFilename()); await d.saveAs(f);
  if (/\.zip$/i.test(f)) cp.execSync(`unzip -o -j "${f}" -d "${out}/jpg"`);
  await b.close(); console.log(fs.readdirSync(out + '/jpg'));
})();
