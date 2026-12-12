// data/p2j মডিউল আসল ব্রাউজারে চালিয়ে PDF → JPG পরীক্ষা (ফোনের আগে CI-তে)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = process.cwd(); const mime = { '.js': 'text/javascript', '.html': 'text/html', '.pdf': 'application/pdf' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8099);
(async () => {
  process.on('unhandledRejection', e => { console.log('::error title=p2j::UNHANDLED ' + String(e && e.message || e).slice(0, 500)); process.exit(1); });
  const b = await chromium.launch(); const p = await b.newPage(); const logs = [];
  p.on('console', m => logs.push(m.text())); p.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  await p.goto('http://localhost:8099/t.pdf'); await p.goto('http://localhost:8099/data/p2j/README.md');
  const res = await p.evaluate(async () => {
    try {
      const m = await import(new URL('/data/p2j/pdf.js', location.href).href);
      const buf = await (await fetch('/t.pdf')).arrayBuffer();
      const pages = await m.convertPdf(new File([buf], 'book.pdf', { type: 'application/pdf' }), { dpi: 150, quality: 0.8, range: '1' });
      return 'OK ' + pages.length + ' ' + pages[0].name + ' ' + pages[0].blob.size + 'B ' + pages[0].blob.type;
    } catch (e) { return 'FAIL ' + (e && e.message || e); }
  });
  console.log('RESULT', res); console.log('::notice title=p2j::' + (res + ' | ' + logs.slice(0, 6).join(' ; ')).replace(/[\r\n]+/g, ' ').slice(0, 900)); await b.close(); srv.close(); process.exit(res.startsWith('OK') ? 0 : 1);
})();
