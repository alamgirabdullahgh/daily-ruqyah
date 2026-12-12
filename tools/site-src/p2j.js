// pdf2jpg.online: কোড নামায় + আসল রূপান্তর চালিয়ে JPG রাখে (ব্যবহার: node p2j.js <pdf> <আউট-ফোল্ডার>)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process');
const pdf = process.argv[2], out = process.argv[3]; fs.mkdirSync(out + '/src', { recursive: true }); fs.mkdirSync(out + '/jpg', { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true }); const p = await ctx.newPage(); let n = 0;
  p.on('response', async r => { try { const u = r.url(), ct = r.headers()['content-type'] || ''; if (/pdf2jpg/.test(u) && /javascript|html|json/.test(ct)) fs.writeFileSync(`${out}/src/${n++}_${u.split('/').pop().split('?')[0] || 'index'}.txt`, '// ' + u + '\n' + await r.text()); } catch {} });
  await p.addInitScript(() => { window.__log = []; window.__blobs = [];
    const ot = HTMLCanvasElement.prototype.toBlob, od = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toBlob = function (cb, type, q) { window.__log.push({ fn: 'toBlob', type, q, w: this.width, h: this.height });
      return ot.call(this, b => { try { const fr = new FileReader(); fr.onload = () => window.__blobs.push(String(fr.result)); fr.readAsDataURL(b); } catch (e) {} cb(b); }, type, q); };
    HTMLCanvasElement.prototype.toDataURL = function (type, q) { const u = od.call(this, type, q); window.__log.push({ fn: 'toDataURL', type, q, w: this.width, h: this.height }); if (window.__blobs.length < 3) window.__blobs.push(u); return u; }; });
  await p.goto('https://www.pdf2jpg.online/', { waitUntil: 'networkidle', timeout: 90000 });
  await p.setInputFiles('input[type=file]', pdf, { timeout: 30000 }); await sleep(4000);
  fs.writeFileSync(out + '/page-after-upload.txt', await p.evaluate(() => document.body.innerText + '\n--- controls ---\n' + [...document.querySelectorAll('select,input,button')].map(e => `${e.tagName} ${e.type || ''} id=${e.id} name=${e.name} val=${e.value} text=${(e.innerText || '').slice(0, 40)} opts=${e.tagName === 'SELECT' ? [...e.options].map(o => o.value + ':' + o.text).join('|') : ''}`).join('\n')));
  const l = p.locator('button,a,[role=button]').filter({ hasText: /convert|start|upload/i }).first(); await l.click({ timeout: 6000 }).catch(() => {});
  await sleep(25000);
  const lg = await p.evaluate(() => window.__log); fs.writeFileSync(out + '/canvas-calls.json', JSON.stringify(lg, null, 1));
  (await p.evaluate(() => window.__blobs.slice(0, 2))).forEach((u, i) => fs.writeFileSync(`${out}/jpg/hook${i}.${/png/.test(u.slice(0, 20)) ? 'png' : 'jpg'}`, Buffer.from(u.split(',')[1], 'base64')));
  fs.writeFileSync(out + '/page-after-convert.txt', await p.evaluate(() => document.body.innerText)); await p.screenshot({ path: out + '/after.png', fullPage: true });
  const dl = p.locator('a,button').filter({ hasText: /download/i }).first(); await dl.isVisible().catch(() => false);
  try { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }), dl.click()]); const f = path.join(out, 'jpg', d.suggestedFilename()); await d.saveAs(f); if (/\.zip$/i.test(f)) cp.execSync(`unzip -o -j "${f}" -d "${out}/jpg"`); } catch (e) { console.log('download skipped', e.message); }
  await b.close(); console.log(fs.readdirSync(out + '/jpg'));
})();
