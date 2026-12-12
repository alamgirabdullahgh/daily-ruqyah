// পৃষ্ঠায় আরবি অংশ ফোনের (Tesseract ara) পদ্ধতিতে কতটা ধরা পড়ে তা দেখা। ব্যবহার: node aratest.js <ছবির ফোল্ডার> <আউট.json>
const { createWorker } = require('tesseract.js'); const fs = require('fs'), path = require('path');
(async () => {
  const dir = process.argv[2], files = fs.readdirSync(dir).filter(f => /^w1500_/.test(f)).sort();
  const w = await createWorker(['ara']), out = {};
  for (const f of files) {
    const r = await w.recognize(path.join(dir, f), {}, { blocks: true });
    const lines = [];
    for (const b of (r.data.blocks || [])) for (const p of b.paragraphs) for (const l of p.lines) {
      const ws = l.words.filter(x => /[\u0600-\u06FF]/.test(x.text));
      if (ws.length) lines.push({ text: l.text.trim(), arWords: ws.map(x => [x.text, Math.round(x.confidence)]), bbox: l.bbox });
    }
    out[f] = { full: r.data.text, lines };
    console.log(f, 'lines-with-arabic', lines.length);
  }
  fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); await w.terminate();
})();
