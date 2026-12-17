/* Daily Ruqyah — PDF থেকে নোট (OCR)। সাইডবার › "PDF থেকে নোট (OCR)"।
   ফোনের PDF/ছবি → পৃষ্ঠা ধরে ছবি → অনলাইন OCR (imagetotext.my) → বইয়ের নামে নোট (Daily Note)।
   লাইব্রেরি অ্যাপের ভেতরে (data/lib, pdf.js 3.11.174), নেট লাগে না। */
(function () {
  "use strict";
  var PDFJS = new URL("data/lib/pdf.min.js?v=1", document.baseURI).href; /* অ্যাপের ভেতরের কপি (pdf.js 3.11.174), নেট লাগে না */
  var PDFW = new URL("data/lib/pdf.worker.min.js?v=1", document.baseURI).href;
  var PDFLIB = new URL("data/lib/pdf-lib.min.js?v=1", document.baseURI).href;
  var box = null, run = null;

  function $(s) { return box.querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bn(n) { return String(n); }
  function plug(n) { try { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[n] || null; } catch (e) { return null; } }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.onload = res;
      s.onerror = function () { rej(new Error("Library failed to load — check internet")); };
      document.head.appendChild(s);
    });
  }
  var pref = "";
  function status(t, err) { var e = $(".po-st"); e.textContent = (t && pref ? pref : "") + t; e.className = "po-st" + (err ? " err" : ""); }

  /* ---------- নাম ---------- */
  function cleanName(n) {
    n = String(n || "");
    try { n = decodeURIComponent(n); } catch (e) {}
    n = n.replace(/\.pdf$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
    return n;
  }
  function sane(t) { t = cleanName(t); return t.length > 2 && !/^(untitled|microsoft word|document|scan|img|image)/i.test(t) && !/^[\w-]{25,}$/.test(t) ? t : ""; }

  /* ---------- PDF আনা ---------- */
  function getBytes(src) {
    return src.file.arrayBuffer().then(function (b) { return { buf: b, name: cleanName(src.file.name) }; });
  }

  /* ---------- মূল কাজ ---------- */
  function badText(t) { var b = (t.match(/[\u0000\uE000-\uF8FF\uFFFD\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length; return b > t.length * 0.02; }
  function textLayer(pg) {
    return pg.getTextContent().then(function (tc) {
      var out = ""; tc.items.forEach(function (it) { out += it.str + (it.hasEOL ? "\n" : ""); });
      out = out.replace(/[ \t]+\n/g, "\n").trim();
      return out.length >= 40 && !badText(out) ? out : "";
    }).catch(function () { return ""; });
  }
  function renderCanvas(pg) {
    var v1 = pg.getViewport({ scale: 1 }), sc = Math.max(1, Math.min(2.5, 1500 / v1.width)), v = pg.getViewport({ scale: sc });
    var cv = document.createElement("canvas"); cv.width = Math.round(v.width); cv.height = Math.round(v.height);
    var ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
    return pg.render({ canvasContext: ctx, viewport: v }).promise.then(function () { return cv; });
  }

  async function ocrJob(o) {
    var pdf = o.pdf, total = o.to || pdf.numPages, text = o.text, title = o.title, noteId = o.noteId, failMsg = "";
    var rendCnt = 0, halt = false, thumbs = {}, lastErr = {}, retrying = {};
    function stp() { return run.stop || halt; }
    var useLayer = true, res = {}, nextSave = o.from, doneCnt = 0, lastSaved = o.from, t0 = Date.now();
    function save(next, done) {
      return window.DRNOTE.put({ id: noteId || undefined, title: title, text: text, ocr: o.part ? undefined : { total: total, next: next, lang: "ara+ben+eng", done: !!done } }).then(function (id) { noteId = id; if (o.onNote) o.onNote(id); });
    }
    function flush() { while (res[nextSave] !== undefined) { text += "\n\n" + res[nextSave]; delete res[nextSave]; nextSave++; } }
    var parallel = 99, tConv = 0, cnt = total - o.from + 1, dead = false, stopP = new Promise(function (r) { run.onStop = r; });
    function tick() {
      if (dead || !run || run.stop) return;
      var el = Math.round((Date.now() - t0) / 1000), left = doneCnt ? Math.round(el / doneCnt * (cnt - doneCnt)) : 0;
      status("Page " + bn(doneCnt) + " / " + bn(cnt) + " done · " + bn(el) + "s" + (doneCnt ? " · ~" + bn(Math.floor(left / 60)) + "m " + bn(left % 60) + "s left" : "") + " · Images " + bn(rendCnt) + " · Path: Site " + bn(pathCnt.site) + ", PDF " + bn(pathCnt.pdf) + ", Canvas " + bn(pathCnt.canvas) + (p2jErr ? " · Site error: " + p2jErr : "") + (Object.keys(retrying).length ? " · ⏳ " + bn(Object.keys(retrying).length) +  " page(s) retrying" : ""));
    }
    var tkr = 0;
    var rq = 0, rw = [];
    function rl(fn) { /* ছবি বানানো একসাথে সর্বোচ্চ ৩টা (v1061-এ ৫৭ সেকেন্ডের নীতি); OCR-এ পাঠানো সীমাহীন */
      return new Promise(function (ok, no) {
        function go() { rq++; fn().then(ok, no).then(function () { rq--; if (rw.length) rw.shift()(); }); }
        if (rq < 3) go(); else rw.push(go);
      });
    }
    /* ব্যর্থ হলে ৩ বার চেষ্টা, তারপর ত্রুটি (অন্য কোনো দুর্বল ইঞ্জিনে নামা হয় না)। সাইট ৩ বারই ফাঁকা দিলে পৃষ্ঠা ফাঁকা ধরা হয় */
    var oq = 0, ow = [];
    function ol(fn) { /* সাইটে OCR-এ পাঠানো কোনো সীমা নেই (সব পৃষ্ঠা একসাথে); ছবি বানানো এতে আটকায় না */
      return new Promise(function (ok, no) {
        function go() { oq++; fn().then(ok, no).then(function () { oq--; if (ow.length) ow.shift()(); }); }
        if (oq < 500) go(); else ow.push(go);
      });
    }
    async function onl(du, n, ext) {
      if (!plug("SiteOcr")) throw new Error("OCR works only in the app (APK)");
      var b64 = du.indexOf(",") >= 0 ? du.split(",")[1] : du, err = null;
      for (var k = 0; k < 3 && !stp(); k++) {
        try { var r = await ol(function () { return plug("SiteOcr").ocr({ b64: b64, name: siteName[n] && !ext ? siteName[n] : "page-" + n + "." + (ext || "jpg") }); }); var t = String(r && r.text || "").trim(); if (t) return t; err = null; }
        catch (e) { err = e; }
        await new Promise(function (z) { setTimeout(z, 2000 * (k + 1)); });
      }
      if (err || stp()) throw err || new Error("Stopped");
      return "";
    }
    /* সাইট যেমন আসল ফাইল হুবহু পাঠায়, তেমনি প্রতিটি পৃষ্ঠার এক-পৃষ্ঠার PDF (আঁকা ছবি নয়) পাঠানো; না হলে আগের ছবি-পথ */
    var srcDoc = null, srcTried = false;
    async function pagePdf(n) {
      if (!o.raw) return "";
      if (!srcTried) { srcTried = true; try { if (!window.PDFLib) await loadScript(PDFLIB); srcDoc = await window.PDFLib.PDFDocument.load(o.raw, { ignoreEncryption: true }); } catch (e) { srcDoc = null; } }
      if (!srcDoc) return "";
      var d = await window.PDFLib.PDFDocument.create(), cp = await d.copyPages(srcDoc, [n - 1]); d.addPage(cp[0]);
      return await d.saveAsBase64();
    }
    /* pdf2jpg.online-এর হুবহু রূপান্তর-কোড (data/p2j): পৃষ্ঠা → JPG (150 DPI, মান ০.৮), তারপর সাইটের মতোই OCR-এ */
    var rawFile = null, p2j = null, siteName = {}; var pathCnt = { site: 0, pdf: 0, canvas: 0 }, p2jErr = "";
    async function siteJpg(n) {
      if (!o.raw) return "";
      if (!p2j) p2j = import(new URL("data/p2j/pdf.js", document.baseURI).href);
      var m = await p2j; if (!rawFile) rawFile = new File([o.raw], "book.pdf", { type: "application/pdf" });
      var pages = await m.convertPdf(rawFile, { dpi: 150, quality: 0.8, range: String(n) });
      if (!pages || !pages[0]) return "";
      var pg = pages[0]; siteName[n] = pg.name;
      return await new Promise(function (ok, no) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result)); }; fr.onerror = no; fr.readAsDataURL(pg.blob); });
    }
    async function one(n) {
      try {
        var pg = await pdf.getPage(n), t = useLayer ? await textLayer(pg) : "";
        if (!t) {
          try { var sj = await rl(function () { return siteJpg(n); }); if (sj) { thumbs[n] = sj; rendCnt++; if (rendCnt === cnt) tConv = Math.round((Date.now() - t0) / 1000); barUp(); pathCnt.site++; t = await onl(sj, n); } } catch (e) { if (stp()) throw e; t = ""; p2jErr = p2jErr || String(e && e.message || e).slice(0, 90); }
        }
        if (!t) {
          try { var pb = await rl(function () { return pagePdf(n); }); if (pb) { pathCnt.pdf++; t = await onl(pb, n, "pdf"); } } catch (e) { if (stp()) throw e; t = ""; }
        }
        if (!t) {
          var du = await rl(async function () { var c0 = await renderCanvas(pg); var u = c0.toDataURL("image/jpeg", 0.85); c0.width = c0.height = 0; return u; });
          rendCnt++; pathCnt.canvas++; barUp(); t = await onl(du, n);
        }
        pg.cleanup(); return t;
      } catch (e) { if (e && e.fatal) throw e; lastErr[n] = "Page " + bn(n) + ": " + (e && e.message || e); return null; }
    }
    /* কোনো পৃষ্ঠা যেন বাদ না পড়ে: ব্যর্থ হলে বারবার (বাড়তে থাকা বিরতিতে, সর্বোচ্চ ৩০ দফা) চেষ্টা; তবু না হলে সেখানেই থেমে নোটে সেভ রাখে, পরে সেখান থেকে চলে */
    async function oneRetry(n) {
      for (var a = 0; ; a++) {
        var t = await one(n);
        if (t !== null) { delete retrying[n]; return t; }
        if (stp() || a >= 30) { delete retrying[n]; failMsg = failMsg || lastErr[n] || ("Page " + bn(n) + " could not be read"); return null; }
        retrying[n] = a + 1;
        for (var w = Math.min(30000, 1500 * Math.pow(2, Math.min(a, 5))), z = 0; z < w && !stp(); z += 500) await sleepMs(500);
        if (stp()) { delete retrying[n]; return null; }
      }
    }
    /* একসাথে কয়েকটা পৃষ্ঠা; কোনো পৃষ্ঠা না পড়া গেলে সেখানেই থামে, যেন পরে সেখান থেকে চালানো যায় */
    var inflight = new Set(), n = o.from;
    function barUp() { /* অগ্রগতি = শেষ হওয়া পৃষ্ঠার সংখ্যা (ক্রম নির্বিশেষে); অনলাইনে ছবি বানানোও কিছুটা ধরা হয় */
      var all = Math.max(1, total - o.from + 1), pc = (rendCnt * 0.2 + doneCnt * 0.8) / all;
      $(".po-bar i").style.width = Math.min(99, Math.round(pc * 100)) + "%";
    }
    function launch(n) {
      var p = oneRetry(n).then(function (t) {
        if (dead) return;
        if (t === null) { halt = true; inflight.delete(p); return; }
        res[n] = t; doneCnt++; flush(); runCard(n, t, thumbs[n]); delete thumbs[n];
        barUp(); tick();
        inflight.delete(p);
        if (nextSave - lastSaved >= 3) { lastSaved = nextSave; return save(nextSave); }
      });
      inflight.add(p); return p;
    }
    tkr = setInterval(function () { if (run && !run.stop) tick(); }, 500); tick();
    while (n <= total && !stp()) {
      while (inflight.size >= parallel + 1) await Promise.race(Array.from(inflight));
      launch(n); n++;
    }
    /* থামান চাপলে চলমান পৃষ্ঠার OCR-এর জন্য অপেক্ষা নয়: এ পর্যন্ত ক্রমানুসারে যা হয়েছে সেটুকু সেভ করে সঙ্গে সঙ্গে থামে */
    await Promise.race([Promise.all(Array.from(inflight)), stopP]);
    dead = run.stop; flush(); clearInterval(tkr);
    var fin = nextSave > total;
    if (noteId || nextSave > o.from) await save(nextSave, fin);
    return { err: failMsg, noteId: noteId, fin: fin, next: nextSave, total: total, cnt: cnt, part: !!o.part, title: title, conv: tConv, secs: Math.round((Date.now() - t0) / 1000) };
  }


  /* ---------- শুধু PDF → JPG: লেখা বের করা নয়; ছবিগুলো ফোনে সেভ (একটা হলে JPG, বেশি হলে একটি ZIP) ---------- */
  var lastImgs = null, lastBase = "";
  var CRCT = null;
  function crc32(u8) {
    if (!CRCT) { CRCT = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c0 = n; for (var k = 0; k < 8; k++) c0 = c0 & 1 ? 0xEDB88320 ^ (c0 >>> 1) : c0 >>> 1; CRCT[n] = c0 >>> 0; } }
    var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRCT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0;
  }
  async function zipBlobs(files) { /* সংকোচন ছাড়া (JPG আগেই সংকুচিত) ZIP */
    var parts = [], cen = [], off = 0, enc = new TextEncoder();
    for (var q = 0; q < files.length; q++) {
      var d = new Uint8Array(await files[q].blob.arrayBuffer()), nm = enc.encode(files[q].name), crc = crc32(d);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
      parts.push(h.buffer, nm, d);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true);
      c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      cen.push(c.buffer, nm); off += 30 + nm.length + d.length;
    }
    var csz = 0; cen.forEach(function (b) { csz += b.byteLength; });
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csz, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [e.buffer]), { type: "application/zip" });
  }
  function saveOut(blob, name) {
    if (!blob.type) blob = new Blob([blob], { type: /\.zip$/i.test(name) ? "application/zip" : "image/jpeg" });
    if (typeof window.__drSaveBlob === "function") return window.__drSaveBlob(blob, name);
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return Promise.resolve();
  }
  async function imgJob(o) {
    var total = o.to || o.pdf.numPages, from = o.from, cnt = total - from + 1, t0 = Date.now(), got = {}, done = 0, failMsg = "", nx = from;
    if (!o.raw) throw new Error("Cannot make images from this file");
    var base = String(o.title).replace(/[^\p{L}\p{M}\p{N}\u200c\u200d ._-]+/gu, " ").replace(/\s+/g, " ").trim() || "pdf", bad = false;
    var m = await import(new URL("data/p2j/pdf.js", document.baseURI).href), rf = new File([o.raw], "book.pdf", { type: "application/pdf" });
    function tick() { var el = Math.round((Date.now() - t0) / 1000); status("Images " + bn(done) + " / " + bn(cnt) + " · " + bn(el) + "s"); }
    var tk = setInterval(function () { if (run && !run.stop) tick(); }, 500); tick();
    async function worker() {
      while (!run.stop && !bad) {
        var k = nx++; if (k > total) return;
        var pg = null, err = null;
        /* কোনো পৃষ্ঠা বাদ যাবে না: ব্যর্থ হলে আবার চেষ্টা */
        for (var a = 0; a < 8 && !run.stop; a++) {
          try { pg = await m.convertPdf(rf, { dpi: 150, quality: 0.8, range: String(k) }); if (pg && pg[0]) break; err = new Error("No image"); pg = null; } catch (e) { err = e; pg = null; }
          await sleepMs(1000 * (a + 1));
        }
        if (!pg) { if (run.stop) return; failMsg = failMsg || "Page " + bn(k) + ": " + (err && err.message || err); bad = true; return; }
        got[k] = pg[0].blob; done++; runTile(k, base + "-" + ("000" + k).slice(-3) + ".jpg", pg[0].blob);
        $(".po-bar i").style.width = Math.min(99, Math.round(done / cnt * 100)) + "%";
      }
    }
    await Promise.all([worker(), worker(), worker()]); clearInterval(tk);
    var keys = Object.keys(got).map(Number).sort(function (a, b) { return a - b; }), secs = Math.round((Date.now() - t0) / 1000);
    /* pdf2jpg-র মতো: নিজে থেকে কিছু ডাউনলোড হয় না; ছবি দেখে বাটন চেপে ডাউনলোড */
    var items = keys.map(function (k) { return { name: base + "-" + ("000" + k).slice(-3) + ".jpg", blob: got[k] }; });
    lastImgs = items; lastBase = base; runImgReady(items, base);
    return { img: true, err: failMsg, n: keys.length, cnt: cnt, out: base, secs: secs, items: items, stopped: run.stop };
  }

  /* ---------- কাজ চলার সময়/পরে ফলাফল দেখার জায়গা ----------
     PDF → JPG: pdf2jpg সাইটের মতো ছবির গ্রিড, প্রতিটিতে ডাউনলোড বোতাম।
     PDF/JPG → TEXT: image-to-text সাইটের মতো — বাঁয়ে পৃষ্ঠার ছবি, ডানে বের হওয়া লেখা, কপি বোতাম; লেখা নিজে থেকেই নোটে সেভ হয়।
     একাধিক বইয়ে: বর্তমান বই ওপরে, শেষ হওয়া প্রতিটি বই নিচে সারিতে ("নোটে যান" সহ)। সংখ্যার কোনো সীমা নেই। */
  var rv = null, thumbQ = Promise.resolve();
  function sleepMs(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  /* ছোট থাম্বনেইল: ফোনের মেমোরি বাঁচাতে পূর্ণ আকারের ছবি দেখানো হয় না (ডাউনলোডে আসল ছবিই যায়) */
  async function mkThumb(blob, w) {
    try {
      var bm = await createImageBitmap(blob), sc = Math.min(1, w / bm.width), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bm.width * sc)); c.height = Math.max(1, Math.round(bm.height * sc));
      c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); try { bm.close(); } catch (e) {}
      return await new Promise(function (ok) { c.toBlob(function (b) { c.width = c.height = 0; ok(b); }, "image/jpeg", 0.72); });
    } catch (e) { return null; }
  }
  function insertSorted(g, el, k) { var c = g.lastElementChild; while (c && +c.dataset.k > k) c = c.previousElementSibling; g.insertBefore(el, c ? c.nextSibling : g.firstChild); }
  /* ---------- ফলাফল দেখার জায়গা ----------
     PDF → JPG: pdf2jpg-র মতো — ছবির গ্রিড (স্ক্রল করে সব পৃষ্ঠা), প্রতিটির নিচে ডাউনলোড; এক ক্লিকে "সব ছবি ডাউনলোড"; নিজে থেকে কিছু ডাউনলোড হয় না।
     PDF/JPG → TEXT: image-to-text-এর মতো — প্রতি পৃষ্ঠার ছবি + বের হওয়া লেখা + কপি; সব পৃষ্ঠা স্ক্রল করে; লেখা নিজে থেকেই নোটে সেভ।
     একাধিক বইয়ে বর্তমান বই ওপরে, শেষ হওয়া বই নিচে সারিতে। */
  function runStart(batch, tot) {
    vwClear(); vw.kind = "run"; var v = $(".po-view"); v.className = "po-view po-runv";
    v.innerHTML = '<div class="po-cur" hidden></div><div class="po-done"></div>';
    rv = { batch: batch, tot: tot, cnt: 0, meth: "" };
  }
  function runBook(title, meth) {
    if (!rv) return; var c = $(".po-cur"); c.hidden = false; rv.meth = meth; rv.cnt = 0;
    c.innerHTML = '<div class="po-bk"><b></b><span class="po-bs"></span>' + (meth === "img" ? '<div class="po-hb"><button type="button" class="po-hall" hidden>⬇ Download All</button><button type="button" class="po-hzip" hidden>🗜 ZIP</button></div>' : '<button type="button" class="po-bn" hidden>📒 Open Note</button>') + '</div><div class="' + (meth === "img" ? "po-grid" : "po-cards") + '"></div>';
    c.querySelector("b").textContent = title; runBs(meth === "img" ? "Making images…" : "Extracting text…");
    $(".po-view").scrollTop = 0;
  }
  function runBs(t) { var e = $(".po-cur .po-bs"); if (e) e.textContent = " — " + t; }
  function runNote(id) { var b = $(".po-cur .po-bn"); if (!b || !id) return; b.hidden = false; b.onclick = function () { location.hash = "#note/" + id; }; }
  function copyText(t, btn) {
    function ok() { var o = btn.textContent; btn.textContent = "✅ Copied"; setTimeout(function () { btn.textContent = o; }, 1600); }
    function fb() { try { var a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); ok(); } catch (e) {} }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(ok, fb); return; } } catch (e) {}
    fb();
  }
  function runCard(n, text, thumb) {
    var g = $(".po-cur .po-cards"); if (!g) return; rv.cnt++;
    var d = document.createElement("div"); d.className = "po-cd"; d.dataset.k = n;
    d.innerHTML = '<div class="po-ch"><b class="po-cn"></b><span class="po-cl"></span><button type="button" class="po-cp">Copy</button></div><div class="po-cb"><img alt="" hidden><div class="po-ct"></div></div>';
    d.querySelector(".po-cn").textContent = "Page " + bn(n);
    d.querySelector(".po-cl").textContent = text ? bn(text.length) + " chars" : "";
    d.querySelector(".po-ct").textContent = text || "(No text found on this page)";
    d.querySelector(".po-cp").onclick = function () { copyText(text || "", this); };
    insertSorted(g, d, n);
    if (thumb) {
      var im = d.querySelector("img"), tok = vw.tok;
      thumbQ = thumbQ.then(async function () {
        try { if (tok !== vw.tok || !d.isConnected) return; var t = await mkThumb(await (await fetch(thumb)).blob(), 220); if (!t) return; var u = URL.createObjectURL(t); vw.urls.push(u); im.src = u; im.hidden = false; } catch (e) {}
      });
    }
    runBs(bn(rv.cnt) + " page(s) done — saving to Note");
  }
  function runTile(k, name, blob) {
    var g = $(".po-cur .po-grid"); if (!g) return; rv.cnt++;
    var d = document.createElement("div"); d.className = "po-tl"; d.dataset.k = k;
    d.innerHTML = '<img alt=""><span class="po-tnm"></span><button type="button" class="po-td">⬇ Download</button>';
    d.children[1].textContent = name;
    d.lastChild.onclick = function () {
      var b = this; b.disabled = true;
      saveOut(blob, name).then(function () { b.textContent = "✅ Saved"; }, function () { b.textContent = "⚠ Failed"; }).then(function () { setTimeout(function () { b.disabled = false; b.textContent = "⬇ Download"; }, 2200); });
    };
    insertSorted(g, d, k);
    var tok = vw.tok;
    thumbQ = thumbQ.then(async function () {
      try { if (tok !== vw.tok || !d.isConnected) return; var t = await mkThumb(blob, 260), u = URL.createObjectURL(t || blob); vw.urls.push(u); d.firstChild.src = u; } catch (e) {}
    });
    runBs(bn(rv.cnt) + " image(s) ready");
  }
  async function dlAll(items, btn) {
    if (btn.disabled) return; btn.disabled = true; var o = btn.textContent, bad = 0;
    for (var i = 0; i < items.length; i++) { btn.textContent = "⬇ " + bn(i + 1) + " / " + bn(items.length); try { await saveOut(items[i].blob, items[i].name); } catch (e) { bad++; } await sleepMs(60); }
    btn.textContent = bad ? "⚠ " + bn(bad) + " failed" : "✅ All saved"; setTimeout(function () { btn.disabled = false; btn.textContent = o; }, 3000);
  }
  function runImgReady(items, base) {
    var h = $(".po-cur .po-bk"); if (!h || !items.length) return;
    var a = h.querySelector(".po-hall"), z = h.querySelector(".po-hzip"); if (!a || !z) return;
    a.hidden = z.hidden = false; a.onclick = function () { dlAll(items, this); };
    z.onclick = async function () { var b = this, o = b.textContent; b.disabled = true; b.textContent = "Making ZIP…"; try { await saveOut(await zipBlobs(items), base + ".zip"); b.textContent = "✅ ZIP saved"; } catch (e) { b.textContent = "⚠ Failed"; } setTimeout(function () { b.disabled = false; b.textContent = o; }, 3000); };
  }
  /* শেষ হওয়া বই নিচের সারিতে (ব্যাচে); ছবির বইয়ে গ্রিডটা সারির ভেতরে "View images"-এ সরে যায় */
  function runDone(title, state, noteId, info, items) {
    var dn = $(".po-done"); if (!dn || !rv || !rv.batch) return;
    var r = document.createElement("div"); r.className = "po-dr " + state;
    r.innerHTML = '<div class="po-drh"><span class="po-dt"></span><button type="button" class="po-dgo" hidden>📒 Open Note</button></div>';
    r.querySelector(".po-dt").textContent = (state === "ok" ? "✅ " : state === "skip" ? "⏭ " : "⚠ ") + title + (info ? " — " + info : "");
    var b = r.querySelector(".po-dgo");
    if (items && items.length) {
      b.hidden = false; b.textContent = "⬇ All Images"; b.onclick = function () { dlAll(items, this); };
      var g = $(".po-cur .po-grid");
      if (g) { var dt = document.createElement("details"), sm = document.createElement("summary"), gh = document.createElement("div"); sm.textContent = "View images"; gh.className = "po-gh"; gh.appendChild(g); dt.appendChild(sm); dt.appendChild(gh); r.appendChild(dt); }
    } else if (noteId) { b.hidden = false; b.onclick = function () { location.hash = "#note/" + noteId; }; }
    dn.insertBefore(r, dn.firstChild); while (dn.children.length > 150) dn.lastChild.remove();
  }

  function scopeVal() {
    var r = box.querySelector('input[name="poScope"]:checked');
    Array.prototype.forEach.call(box.querySelectorAll(".po-sc .po-rd"), function (d) { var i = d.querySelector('input[type=radio]'); d.classList.toggle("on", !!(i && i.checked)); });
    return r ? r.value : "all";
  }
  /* ---------- দেখার জায়গা: বাছা ছবি/PDF এখানে দেখা যায় ----------
     ছবি: একটা হলে একটা, একাধিক হলে পাশাপাশি। একটি PDF: পৃষ্ঠাগুলো ওপর-নিচে (দরকারমতো আঁকা)। একাধিক PDF: একটার পাশে আরেকটার প্রথম পৃষ্ঠা। */
  var vw = { tok: 0, kind: "", doc: null, total: 0, obs: null, q: [], busy: false, urls: [] }, pv = { cur: 0 };
  function vwMsg(t) { var e = $(".po-pc"); if (e) { e.textContent = t || ""; e.hidden = !t; } }
  function vwClear() {
    vw.tok++; vw.kind = ""; vw.total = 0; vw.q = []; vw.busy = false; pv.cur = 0;
    if (vw.obs) { vw.obs.disconnect(); vw.obs = null; }
    if (vw.doc) { try { vw.doc.destroy && vw.doc.destroy(); } catch (e) {} vw.doc = null; }
    vw.urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} }); vw.urls = [];
    var v = $(".po-view"); if (v) { v.innerHTML = ""; v.className = "po-view"; v.scrollTop = 0; v.scrollLeft = 0; } vwMsg("");
  }
  function vwDrop(bx) { if (!bx.dataset.r) return; var c = bx.querySelector("canvas"); if (c) { c.width = c.height = 0; c.remove(); } bx.dataset.r = ""; }
  function vwQueue(n, tok) {
    if (tok !== vw.tok) return; var bx = $(".po-view").children[n - 1]; if (!bx || bx.dataset.r) return;
    bx.dataset.r = "q"; vw.q.push(n); vwPump(tok);
  }
  async function vwPump(tok) {
    if (vw.busy) return; vw.busy = true;
    while (vw.q.length && tok === vw.tok) {
      var n = vw.q.shift(), v = $(".po-view"), bx = v.children[n - 1];
      if (!bx || bx.dataset.r !== "q") continue;
      try {
        var pg = await vw.doc.getPage(n), v0 = pg.getViewport({ scale: 1 }), cw = (v.clientWidth || 320) * Math.min(2, window.devicePixelRatio || 1), vp = pg.getViewport({ scale: Math.min(2.5, cw / v0.width) });
        var cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
        await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
        try { pg.cleanup(); } catch (e) {}
        if (tok !== vw.tok || bx.dataset.r !== "q") continue;
        bx.style.aspectRatio = v0.width + " / " + v0.height; bx.insertBefore(cv, bx.firstChild); bx.dataset.r = "d";
      } catch (e) { bx.dataset.r = ""; }
    }
    if (tok === vw.tok) vw.busy = false;
  }
  async function vwPdf(src, tok) {
    var v = $(".po-view"); vw.kind = "pdf"; v.className = "po-view po-col1";
    v.innerHTML = '<div class="po-ph">Loading…</div>';
    try {
      var b = await getBytes(src); await lib(); pdf3.GlobalWorkerOptions.workerSrc = PDFW;
      var d = await pdf3.getDocument({ data: b.buf }).promise;
      if (tok !== vw.tok) { try { d.destroy && d.destroy(); } catch (e) {} return; }
      var p1 = await d.getPage(1), v0 = p1.getViewport({ scale: 1 }); try { p1.cleanup(); } catch (e) {}
      if (tok !== vw.tok) return;
      vw.doc = d; vw.total = d.numPages; v.innerHTML = "";
      for (var n = 1; n <= d.numPages; n++) { var bx = document.createElement("div"); bx.className = "po-pgbox"; bx.setAttribute("data-p", n); bx.style.aspectRatio = v0.width + " / " + v0.height; bx.innerHTML = '<span class="po-pn">' + bn(n) + "</span>"; v.appendChild(bx); }
      vw.obs = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) vwQueue(+e.target.getAttribute("data-p"), tok); else vwDrop(e.target); }); }, { root: v, rootMargin: "500px 0px" });
      Array.prototype.forEach.call(v.children, function (c) { vw.obs.observe(c); });
      pvUpdate();
    } catch (e) { if (tok === vw.tok) { vw.kind = ""; v.innerHTML = '<div class="po-ph">⚠ Cannot show: ' + esc(e && e.message || e) + "</div>"; } }
  }
  async function vwThumbs(f, tok) {
    var v = $(".po-view"); vw.kind = "multi"; v.className = "po-view po-strip";
    f.forEach(function (x, i) { var d = document.createElement("div"); d.className = "po-pgbox po-th"; d.innerHTML = '<div class="po-cv"></div><span class="po-tn"></span>'; d.lastChild.textContent = bn(i + 1) + ". " + cleanName(x.name); v.appendChild(d); });
    vwMsg(bn(f.length) + " PDFs — first page of each");
    try { await lib(); } catch (e) { vwMsg("⚠ " + (e && e.message || e)); return; }
    pdf3.GlobalWorkerOptions.workerSrc = PDFW;
    for (var i = 0; i < f.length; i++) {
      if (tok !== vw.tok) return;
      var card = v.children[i];
      try {
        var d = await pdf3.getDocument({ data: await f[i].arrayBuffer() }).promise, pg = await d.getPage(1);
        var v0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: Math.min(1.6, 320 / v0.width) }), cv = document.createElement("canvas");
        cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
        await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
        var np = d.numPages; try { d.destroy && d.destroy(); } catch (e) {}
        if (tok !== vw.tok) return;
        card.firstChild.appendChild(cv); card.lastChild.textContent = bn(i + 1) + ". " + cleanName(f[i].name) + " · " + bn(np) + " pages";
      } catch (e) { if (card) card.lastChild.textContent = bn(i + 1) + ". " + cleanName(f[i].name) + " (cannot show)"; }
    }
  }
  function vwRefresh() {
    var v = $(".po-view"); if (!v || run) return; vwClear();
    var f = pickedFiles(), tok = vw.tok, isI = f.length && /^image\//.test(f[0].type || "");
    if (!f.length) { v.innerHTML = '<div class="po-ph">Preview Screen</div>'; return; }
    if (isI) {
      vw.kind = "img"; vw.total = f.length; v.className = "po-view po-strip" + (f.length > 1 ? "" : " one");
      f.forEach(function (x, i) { var u = URL.createObjectURL(x), d = document.createElement("div"); vw.urls.push(u); d.className = "po-pgbox"; d.setAttribute("data-p", i + 1); d.innerHTML = '<img decoding="async" alt=""><span class="po-pn">' + bn(i + 1) + "</span>"; d.firstChild.src = u; v.appendChild(d); });
      pvUpdate(); return;
    }
    if (f.length > 1) { vwThumbs(f, tok); return; }
    vwPdf({ file: f[0] }, tok);
  }
  function pvReset() { vwRefresh(); }
  function vwMark(a, b) {
    var v = $(".po-view"); Array.prototype.forEach.call(v.querySelectorAll(".sel"), function (e) { e.classList.remove("sel"); });
    if (!(a >= 1)) return; b = Math.min(b, vw.total);
    for (var n = a; n <= b; n++) { var e = v.children[n - 1]; if (e) e.classList.add("sel"); }
  }
  function vwFocus(n, tail) {
    if (!vw.total) return;
    if (n > vw.total) { vwMsg("Only " + bn(vw.total) + " pages; no page " + bn(n)); return; }
    var v = $(".po-view"), bx = v.children[n - 1];
    if (bx) { if (vw.kind === "img") v.scrollLeft = bx.offsetLeft - 8; else v.scrollTop = Math.max(0, bx.offsetTop - 4); }
    vwMsg("Page " + bn(n) + " / " + bn(vw.total) + (tail || ""));
  }
  /* কোন ধরন/বাক্স বাছা, সে অনুযায়ী দেখার জায়গায় ওই পৃষ্ঠায় যাওয়া ও বাছা অংশ চিহ্নিত করা */
  function pvUpdate() {
    if (!box || !$(".po-view")) return;
    var sc = scopeVal();
    if (vw.kind !== "pdf" && vw.kind !== "img") return;
    if (sc === "all") { vwMark(0, 0); vwMsg("Total " + bn(vw.total) + " pages"); return; }
    var pr = parsePages($(".po-pl").value);
    if (!pr.segs.length) { vwMark(0, 0); vwMsg(pr.err || "Total " + bn(vw.total) + " pages"); return; }
    var v = $(".po-view"); Array.prototype.forEach.call(v.querySelectorAll(".sel"), function (e) { e.classList.remove("sel"); });
    pr.segs.forEach(function (g) { for (var n = g[0]; n <= Math.min(g[1], vw.total); n++) { var e = v.children[n - 1]; if (e) e.classList.add("sel"); } });
    vwFocus(pr.segs[0][0], pr.err ? " — " + pr.err : "");
  }
  /* "5, 10-25, 2 7" → ক্রমে সাজানো, জোড়া লাগানো [শুরু, শেষ] তালিকা; বাংলা/আরবি সংখ্যাও চলে */
  function parsePages(str) {
    var t = String(str || "").replace(/[\u09E6-\u09EF]/g, function (c) { return c.charCodeAt(0) - 0x9E6; }).replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; })
      .replace(/[\u2010-\u2015\u2212~]/g, "-").replace(/\s*-\s*/g, "-").replace(/\s+to\s+/gi, "-").replace(/[\u060C;\s]+/g, ",");
    var segs = [], err = "";
    t.split(",").forEach(function (p) {
      if (!p) return;
      var m = /^(\d+)(?:-(\d+))?$/.exec(p);
      if (!m) { err = err || "Invalid: " + p; return; }
      var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
      if (a < 1 || b < a) { err = err || "Invalid: " + p; return; }
      segs.push([a, b]);
    });
    segs.sort(function (x, y) { return x[0] - y[0]; });
    var out = []; segs.forEach(function (g) { var l = out[out.length - 1]; if (l && g[0] <= l[1] + 1) l[1] = Math.max(l[1], g[1]); else out.push([g[0], g[1]]); });
    return { segs: out, err: err };
  }
  /* পাতার উচ্চতা: ওপরের দেখার জায়গা থেকে নিচের নেভিগেশন বার পর্যন্ত; মাঝে দেখার জায়গা বাড়ে-কমে, বাকি অপশন নিচে আটকে থাকে */
  function fit() {
    if (!box || box.hidden) return;
    var nav = document.querySelector(".dr-bnav"), nh = nav && getComputedStyle(nav).display !== "none" ? Math.round(nav.getBoundingClientRect().height) : 0;
    var top = box.getBoundingClientRect().top + (window.pageYOffset || 0), h = (window.innerHeight || document.documentElement.clientHeight) - top - nh - 6;
    if (h >= 220) box.style.height = Math.round(h) + "px";
  }
  var sel = [];
  function methVal() { var r = box.querySelector('input[name="poMeth"]:checked'); return r ? r.value : "jpg"; }
  function isPdf(x) { return /^application\/pdf/.test(x.type || "") || /\.pdf$/i.test(x.name || ""); }
  function byName(a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); }
  /* বাছাই: একাধিক PDF (বা ফোল্ডার) = প্রতিটি আলাদা বই; শুধু ছবি = এক বইয়ের পৃষ্ঠা */
  function pickedFiles() {
    var f = sel.slice(), pd = f.filter(isPdf);
    if (pd.length) return pd.sort(byName);
    return f.filter(function (x) { return /^image\//.test(x.type || ""); }).sort(byName);
  }
  /* ছবির তালিকাকে PDF-এর মতো বই বানানো: প্রতিটি ছবি = এক পৃষ্ঠা (পৃষ্ঠার ক্রম = ফাইলের নামের ক্রম) */
  function imgDoc(files) {
    return { numPages: files.length, getMetadata: function () { return Promise.resolve(null); },
      getPage: function (n) {
        return createImageBitmap(files[n - 1]).then(function (bm) {
          return { getViewport: function (o) { var k = (o && o.scale) || 1; return { width: bm.width * k, height: bm.height * k }; },
            getTextContent: function () { return Promise.reject(new Error("no text")); },
            render: function (a) { a.canvasContext.drawImage(bm, 0, 0, a.viewport.width, a.viewport.height); return { promise: Promise.resolve() }; },
            cleanup: function () { try { bm.close(); } catch (e) {} } };
        });
      } };
  }
  function start() {
    if (run) return;
    var files = pickedFiles(), file = files[0] || null, isImg = !!(file && /^image\//.test(file.type || ""));
    if (!file) { status("Choose PDF/Image", true); return; }
    var batch = !isImg && files.length > 1;
    var scope = batch ? "all" : scopeVal(), meth = methVal(), q1 = 0, q2 = 0, segs = [];
    if (scope === "list") {
      var pr = parsePages($(".po-pl").value);
      if (pr.err) { status(pr.err + " — use like 5, 10-25, 2, 7", true); return; }
      if (!pr.segs.length) { status("Enter page numbers (like 5, 10-25, 2, 7) or choose All Page", true); return; }
      segs = pr.segs; scope = "rng";
    }
    if (meth === "img" && isImg) { status("This is already an image; PDF to JPG is for PDF", true); return; }
    run = { stop: false }; runStart(batch, files.length);
    $(".po-bar i").style.width = "0%";
    $(".po-go").hidden = true; $(".po-stop").hidden = false; $(".po-open").hidden = true; $(".po-zip").hidden = true; lastImgs = null; $(".po-reset").hidden = true;
    var keep = plug("OfflineAudio");
    function awake(on, t) { try { keep && keep.prebuild({ on: on, text: t || "Making note from PDF" }); } catch (e) {} }
    var wl = null; try { navigator.wakeLock && navigator.wakeLock.request("screen").then(function (l) { wl = l; }, function () {}); } catch (e) {}
    awake(true);
    function finish() { pref = ""; awake(false); try { wl && wl.release(); } catch (e) {} run = null; $(".po-go").hidden = false; $(".po-stop").hidden = true; $(".po-reset").hidden = false; }
    status("Preparing…");

    /* একটি বই (PDF/ছবির সেট) প্রক্রিয়া; ফল r ফেরত */
    function core(f) {
      var rawBuf = null;
      return (isImg ? Promise.resolve({ name: cleanName(file.name.replace(/\.[a-z0-9]+$/i, "")) }) : getBytes({ file: f })).then(function (src) {
        status("Loading library…");
        return Promise.all([isImg ? 0 : lib()]).then(function () {
          if (isImg) return imgDoc(files);
          pdf3.GlobalWorkerOptions.workerSrc = PDFW;
          try { rawBuf = src.buf.slice(0); } catch (e) { rawBuf = null; }
          return pdf3.getDocument({ data: src.buf }).promise;
        }).then(function (pdf) {
          return pdf.getMetadata().catch(function () { return null; }).then(function (md) {
            /* ফোল্ডার/একাধিক ফাইলে বইয়ের নাম = ফাইলের নাম (প্রতিটি আলাদা নোট, নিজের নামে) */
            var title = (batch ? sane(src.name) : "") || sane(md && md.info && md.info.Title) || sane(src.name) || ("PDF " + new Date().toLocaleDateString());
            return window.DRNOTE.findOcr(title).then(function (old) {
              var part = scope !== "all";
              if (part) {
                if (q1 > pdf.numPages) throw new Error("Only " + bn(pdf.numPages) + " pages; no page " + bn(q1));
                q2 = Math.min(q2, pdf.numPages); title = title + " (Page " + bn(q1) + (q2 > q1 ? "–" + bn(q2) : "") + ")";
              }
              var j = { pdf: pdf, raw: rawBuf, from: part ? q1 : 1, to: part ? q2 : 0, part: part, meth: meth, text: title + "\n", title: title, noteId: "" };
              if (batch && meth !== "img" && old && old.ocr && old.ocr.done && old.ocr.total === pdf.numPages) { j.skip = true; j.noteId = old.id; return j; }
              if (!part && meth !== "img" && old && old.ocr && old.ocr.total === pdf.numPages && old.ocr.next > 1 && old.ocr.next <= pdf.numPages && (batch || confirm("“" + title + "” was done up to page " + bn(old.ocr.next - 1) + ". Continue from there? (Cancel = start over)"))) {
                j.noteId = old.id; j.from = old.ocr.next;
                return window.DRNOTE.getText(old.id).then(function (t) { j.text = t || j.text; return j; });
              }
              return j;
            });
          });
        });
      }).then(function (j) { if (j.skip) return { skip: true, title: j.title, noteId: j.noteId }; runBook(j.title, j.meth); j.onNote = runNote; return j.meth === "img" ? imgJob(j) : ocrJob(j); });
    }

    function report(r) {
      runBs(r.img ? (r.n && r.n === r.cnt ? "✅ " + bn(r.n) + " image(s) ready — Download" : "⚠ " + bn(r.n || 0) + "/" + bn(r.cnt) + " images") : r.fin ? "✅ Done — text saved to Note" : "⏸ Progress saved to Note");
      var m = Math.floor(r.secs / 60), sc = r.secs % 60;
      if (r.img) {
        if (r.n && r.n === r.cnt) { $(".po-bar i").style.width = "100%"; status("✅ " + bn(r.n) + " image(s) ready (" + bn(m) + "m " + bn(sc) + "s) — scroll up to view; tap Download or Download All"); }
        else if (r.n) status("⚠ " + bn(r.n) + "/" + bn(r.cnt) + " images made" + (r.err ? ". " + r.err : ". Stopped") + " — you can download them", !!r.err);
        else status("⚠ " + (r.err || "No images made"), true);
        $(".po-zip").hidden = true;
        return;
      }
      if (r.fin) { $(".po-bar i").style.width = "100%"; status("✅ Done — saved to Note “" + r.title + "” (" + bn(r.cnt) + " pages, " + bn(m) + "m " + bn(sc) + "s" + (r.conv ? "; images in " + bn(r.conv) + "s" : "") + ")"); }
      else if (r.err) status("⚠ Stopped — " + r.err + ". Done up to page " + bn(r.next - 1) + "; try again later.", true);
      else status("Stopped — saved to Note up to page " + bn(r.next - 1) + ". Start again with the same file to continue.");
      $(".po-open").textContent = "📝 Open Note"; $(".po-open").hidden = !r.noteId; $(".po-open").onclick = function () { location.hash = "#note/" + r.noteId; };
    }

    if (!batch && segs.length > 1) {
      (async function () {
        var done = 0, last = null;
        for (var i = 0; i < segs.length && !run.stop; i++) {
          q1 = segs[i][0]; q2 = segs[i][1]; pref = "(" + bn(i + 1) + "/" + bn(segs.length) + ") Pages " + bn(q1) + (q2 > q1 ? "–" + bn(q2) : "") + " — ";
          $(".po-bar i").style.width = "0%";
          last = await core(file); report(last);
          if (last.err || !(last.fin || (last.img && last.n && last.n === last.cnt))) break;
          done++;
        }
        pref = "";
        if (done === segs.length) status("✅ Done — " + bn(done) + " page groups, each saved" + (meth === "img" ? " as images" : " as its own note (Page range in title)"));
      })().catch(function (e) { status("⚠ " + (e && e.message || e), true); }).then(finish); return;
    }
    if (!batch && segs.length === 1) { q1 = segs[0][0]; q2 = segs[0][1]; }
    if (!batch) { core(file).then(report).catch(function (e) { status("⚠ " + (e && e.message || e), true); }).then(finish); return; }

    /* ব্যাচ: একটার পর একটা; প্রতিটি নিজের নামের আলাদা নোটে (বা আলাদা JPG-তে) */
    var tot = files.length, okN = 0, skipN = 0, noteN = 0, bad = [], k = 0;
    (async function () {
      for (; k < tot && !run.stop; k++) {
        pref = "(" + bn(k + 1) + "/" + bn(tot) + ") " + cleanName(files[k].name) + " — ";
        $(".po-bar i").style.width = "0%";
        try {
          var r = await core(files[k]);
          var tt = r.title || r.out || cleanName(files[k].name), good = r.img ? (r.n && r.n === r.cnt) : r.fin;
          if (r.skip) { skipN++; if (r.noteId) noteN++; runDone(tt, "skip", r.noteId, "Already done"); }
          else if (good) { okN++; if (!r.img) noteN++; runBs("✅ Done"); runDone(tt, "ok", r.img ? "" : r.noteId, r.img ? bn(r.n) + " image(s)" : bn(r.cnt) + " pages saved", r.items); }
          else { bad.push(cleanName(files[k].name) + (r.err ? " (" + r.err + ")" : run.stop ? " (stopped)" : "")); if (!r.img && r.noteId) noteN++; runDone(tt, "bad", r.img ? "" : r.noteId, r.err || (run.stop ? "Stopped" : "Not finished"), r.items); }
        } catch (e) { bad.push(cleanName(files[k].name) + " (" + String(e && e.message || e).slice(0, 80) + ")"); runDone(cleanName(files[k].name), "bad", "", String(e && e.message || e).slice(0, 80)); }
      }
      pref = ""; $(".po-bar i").style.width = (k >= tot ? "100%" : "0%");
      var left = tot - k;
      if (noteN && meth !== "img") { var oo = $(".po-open"); oo.textContent = "📒 All Notes"; oo.hidden = false; oo.onclick = function () { location.hash = "#note"; }; }
      status((bad.length || left ? "⚠ " : "✅ ") + bn(okN) + " of " + bn(tot) + (meth === "img" ? " converted" : " saved as separate notes") + (skipN ? ", " + bn(skipN) + " already done (skipped)" : "") + (left ? ", " + bn(left) + " left (stopped; start again to continue)" : "") + (bad.length ? ". Problems: " + bad.join("; ") : ""), !!(bad.length));
    })().catch(function (e) { status("⚠ " + (e && e.message || e), true); }).then(finish);
  }

  /* পাতা খোলার সময়ই পেছনে pdf.js লোড (শুরু চাপার আগে তৈরি); ছবি-রূপান্তরের কোডও আগাম আনা */
  /* ⚠ data/p2j/pdf.js (v5) নিজেই window.pdfjsLib বসায়; তাই আমাদের pdf.js 3.11 লোড হওয়ামাত্র আলাদা চলকে (pdf3) রাখি, আর p2j তার পরে আনি */
  var pdf3 = null, libP = null;
  function lib() {
    if (!libP) libP = loadScript(PDFJS).then(function () { pdf3 = window.pdfjsLib; }, function (e) { libP = null; throw e; });
    return libP;
  }
  var warmed = false;
  function warm() { if (warmed) return; warmed = true; lib().then(function () { return import(new URL("data/p2j/pdf.js", document.baseURI).href); }).catch(function () {}); }
  function show() { build(); warm(); fit(); requestAnimationFrame(fit); setTimeout(fit, 250); setTimeout(fit, 800); setTimeout(fit, 1800); }
  function build() {
    if (box) return;
    box = document.getElementById("drPdfOcr"); if (!box) return;
    box.innerHTML = '<div class="po-card">' +
      '<div class="po-vwrap"><div class="po-view"></div><div class="po-pc" hidden></div></div>' +
      '<div class="po-dock"><div class="po-row"><input class="po-file" type="file" accept="application/pdf,.pdf,image/*" multiple hidden><button type="button" class="po-pick">📄 PDF / IMAGE</button></div><div class="po-fn"></div>' +
      '<div class="po-opt"><label>Which Page</label><div class="po-sc">' +
      '<div class="po-rd po-rdall"><label><input type="radio" name="poScope" value="all" checked> All Page</label></div>' +
      '<div class="po-rd po-rdlist"><label><input type="radio" name="poScope" value="list"></label><input class="po-pl" type="text" inputmode="tel" autocomplete="off" placeholder="5, 10-25, 2, 7"></div>' +
      '</div>' +
      '<label>Method</label><div class="po-meth"><label class="po-rd"><input type="radio" name="poMeth" value="img"> PDF to JPG</label><label class="po-rd"><input type="radio" name="poMeth" value="jpg" checked> PDF/JPG to TEXT</label></div></div>' +
      '<div class="po-bar"><i></i></div><div class="po-st"></div>' +
      '<button type="button" class="po-open" hidden>📝 Open Note</button><button type="button" class="po-zip" hidden>🗜 Save as ZIP too</button>' +
      '<div class="po-act"><button type="button" class="po-go">▶ Start</button><button type="button" class="po-stop" hidden>⏹ Stop & Save</button><button type="button" class="po-reset">🔄 Reset</button></div>' +
      '</div></div>';
    $(".po-pick").onclick = function () { $(".po-file").click(); };
    window.addEventListener("resize", fit); try { window.visualViewport && window.visualViewport.addEventListener("resize", fit); } catch (e) {}
    vwRefresh();
    function picked(inp) {
      sel = Array.prototype.slice.call(inp.files || []);
      var f = pickedFiles(), isI = f.length && /^image\//.test(f[0].type || "");
      $(".po-fn").textContent = !f.length ? (sel.length ? "No PDF/image here" : "") : isI && f.length > 1 ? bn(f.length) + " images (pages by name)" : f.length > 1 ? bn(f.length) + " PDFs — separate notes, one by one" : f[0].name;
      $(".po-sc").style.opacity = f.length > 1 && !isI ? ".4" : ""; pvReset(); pvUpdate();
    }
    $(".po-file").onchange = function () { picked(this); };
    try { localStorage.removeItem("drPoGk"); localStorage.removeItem("drPoEng"); } catch (e) {}
    function rdSel(v) { var r = box.querySelector('input[name="poScope"][value="' + v + '"]'); if (r && !r.checked) r.checked = true; }
    Array.prototype.forEach.call(box.querySelectorAll('input[name="poScope"]'), function (r) { r.onchange = function () { pvUpdate(); }; });
    $(".po-pl").onfocus = $(".po-pl").oninput = function () { rdSel("list"); pvUpdate(); };
    Array.prototype.forEach.call(box.querySelectorAll(".po-sc .po-rd"), function (d) { d.onclick = function (e) { var t = e.target; if (t.tagName === "INPUT") return; var r = d.querySelector('input[type=radio]'); if (r) { r.checked = true; if (d.classList.contains("po-rdlist")) $(".po-pl").focus(); pvUpdate(); } }; });
    pvUpdate();
    /* রিসেট: বাছাই-করা ফাইল, অগ্রগতি, ফল সব সাফ; চলার সময় নয় */
    $(".po-reset").onclick = function () {
      if (run) return;
      $(".po-file").value = ""; sel = []; $(".po-fn").textContent = ""; $(".po-bar i").style.width = "0%";
      status(""); $(".po-open").hidden = true; $(".po-zip").hidden = true; lastImgs = null; var ra = box.querySelector('input[name="poScope"][value="all"]'); if (ra) ra.checked = true; $(".po-pl").value = ""; pvReset(); var rr = box.querySelector('input[name="poMeth"][value="jpg"]'); if (rr) rr.checked = true; pvUpdate();
    };
    $(".po-zip").onclick = async function () {
      if (!lastImgs || !lastImgs.length || run) return; var b = this; b.disabled = true; status("Making ZIP…");
      try { var nm = lastBase + ".zip"; await saveOut(await zipBlobs(lastImgs), nm); status("✅ ZIP saved — “" + nm + "” (Downloads › DailyRuqyah)"); } catch (e) { status("⚠ ZIP failed: " + (e && e.message || e), true); }
      b.disabled = false;
    };
    $(".po-go").onclick = start;
    $(".po-stop").onclick = function () { if (run && !run.stop) { run.stop = true; status("Stopping…"); try { run.onStop && run.onStop(); } catch (e) {} } };
  }

  /* অ্যাপের নিজের পাতা (#pdfocr): app.js-এর route() এটা খোলে; নেভিগেশন ও ফোনের ব্যাক বাটন Daily Note-এর মতোই */
  window.DRPDFOCR = { show: show };
  if (/^#pdfocr/.test(location.hash || "")) { var h0 = document.getElementById("drPdfOcr"); if (h0 && !h0.hidden) show(); }
})();
