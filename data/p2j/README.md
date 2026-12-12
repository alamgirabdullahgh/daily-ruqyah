pdf2jpg.online-এর হুবহু কপি (২০২৬-১২-১২): pdf.js = _astro/pdf.CsLl-ey4.js, pdf.worker.js = pdf.worker.min.iDqQPrd3.mjs (শুধু নাম বদল, MIME-র জন্য)।
একমাত্র বদল: pdf.js-এ ওয়ার্কারের পথ `/_astro/...mjs` → `new URL('pdf.worker.js',import.meta.url).href`।
ব্যবহার: pdfocr.js → siteJpg() → convertPdf(file,{dpi:150,quality:0.8,range:'<n>'}) — সাইটের ডিফল্টই।
