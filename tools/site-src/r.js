// অ্যাপের আসল pdf.js (3.11.174) দিয়ে একটি পৃষ্ঠা ভিন্ন সেটিংয়ে আঁকে। ব্যবহার: node r.js <pdf> <পৃষ্ঠা> <আউট-ফোল্ডার>
const { chromium } = require('playwright'); const fs = require('fs');
const [pdf, pg, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); await p.goto('about:blank');
  await p.addScriptTag({ url: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js' });
  const r = await p.evaluate(async ({ b64, pg }) => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const d = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b64), c => c.charCodeAt(0)) }).promise; const page = await d.getPage(+pg); const o = {};
    async function rd(scale, q, fmt) { const v = page.getViewport({ scale }); const cv = document.createElement('canvas'); cv.width = Math.round(v.width); cv.height = Math.round(v.height); const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); await page.render({ canvasContext: c, viewport: v }).promise; return cv.toDataURL(fmt, q); }
    const v1 = page.getViewport({ scale: 1 });
    o['A_app_1500w_q85.jpg'] = await rd(Math.max(1, Math.min(2.5, 1500 / v1.width)), 0.85, 'image/jpeg');
    o['B_p2j_150dpi_q80.jpg'] = await rd(150 / 72, 0.8, 'image/jpeg');
    o['C_300dpi_q95.jpg'] = await rd(300 / 72, 0.95, 'image/jpeg');
    return o;
  }, { b64: fs.readFileSync(pdf).toString('base64'), pg });
  for (const [k, u] of Object.entries(r)) fs.writeFileSync(`${out}/${k}`, Buffer.from(u.split(',')[1], 'base64'));
  await b.close(); console.log(Object.keys(r));
})();
