/* Daily Ruqyah — PDF থেকে নোট (OCR)। সাইডবার › "PDF থেকে নোট (OCR)"।
   লিংক (Google Drive বা যেকোনো ওয়েবসাইট) বা ফোনের PDF → পৃষ্ঠা ধরে ছবি → অনলাইন OCR (imagetotext.my) → বইয়ের নামে নোট (Daily Note)।
   লাইব্রেরি অ্যাপের ভেতরে (data/lib, pdf.js 3.11.174), নেট লাগে না। লিংক নামানো অ্যাপে নেটিভ PdfFetch প্লাগিন দিয়ে (CORS বাধা এড়াতে)। */
(function () {
  "use strict";
  var PDFJS = new URL("data/lib/pdf.min.js?v=1", document.baseURI).href; /* অ্যাপের ভেতরের কপি (pdf.js 3.11.174), নেট লাগে না */
  var PDFW = new URL("data/lib/pdf.worker.min.js?v=1", document.baseURI).href;
  var PDFLIB = new URL("data/lib/pdf-lib.min.js?v=1", document.baseURI).href;
  var box = null, run = null;

  function $(s) { return box.querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bn(n) { return String(n).replace(/\d/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; }); }
  function plug(n) { try { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[n] || null; } catch (e) { return null; } }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.onload = res;
      s.onerror = function () { rej(new Error("লাইব্রেরি আনা যায়নি — ইন্টারনেট দেখুন")); };
      document.head.appendChild(s);
    });
  }
  var pref = "";
  function status(t, err) { var e = $(".po-st"); e.textContent = (t && pref ? pref : "") + t; e.className = "po-st" + (err ? " err" : ""); }

  /* ---------- লিংক ও নাম ---------- */
  function driveId(u) {
    var m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(u) || /drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([\w-]+)/.exec(u) || /docs\.google\.com\/(?:uc|file\/d\/)([\w-]+)/.exec(u);
    return m ? m[1] : "";
  }
  function directUrl(u) {
    u = String(u || "").trim();
    if (/drive\.google\.com\/drive\/folders\//.test(u)) throw new Error("এটা ফোল্ডারের লিংক। একটা PDF ফাইলের লিংক দিন (ফাইলে চেপে “শেয়ার › লিংক কপি”)।");
    var id = driveId(u);
    if (id) return "https://drive.usercontent.google.com/download?id=" + id + "&export=download&confirm=t";
    if (!/^https?:\/\//i.test(u)) throw new Error("সঠিক লিংক দিন (https:// দিয়ে শুরু)");
    return u;
  }
  function dispName(cd) {
    if (!cd) return "";
    var m = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(cd);
    if (m) { try { return decodeURIComponent(m[1]); } catch (e) {} }
    m = /filename\s*=\s*"?([^";]+)"?/.exec(cd);
    return m ? m[1] : "";
  }
  function cleanName(n) {
    n = String(n || "");
    try { n = decodeURIComponent(n); } catch (e) {}
    n = n.replace(/\.pdf$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
    return n;
  }
  function sane(t) { t = cleanName(t); return t.length > 2 && !/^(untitled|microsoft word|document|scan|img|image)/i.test(t) && !/^[\w-]{25,}$/.test(t) ? t : ""; }

  /* ---------- PDF আনা ---------- */
  var WEBPAGE = "এই লিংকটা সরাসরি PDF নয়, একটা ওয়েবপাতা। ব্রাউজারে পাতাটা খুলে PDF ফোনে নামান, তারপর এখানে “PDF বা ছবি বাছুন” চাপুন।";
  function isPdf(b) { return String.fromCharCode.apply(null, new Uint8Array(b.slice(0, 5))) === "%PDF-"; }
  /* পাতায় ঠিক একটা সরাসরি .pdf বা Drive ফাইলের লিংক থাকলে সেটা */
  function pageLink(html, base) {
    var found = [];
    new DOMParser().parseFromString(html, "text/html").querySelectorAll("a[href]").forEach(function (a) {
      try {
        var u = new URL(a.getAttribute("href"), base);
        if (/^https?:$/.test(u.protocol) && (driveId(u.href) || /\.pdf$/i.test(u.pathname)) && found.indexOf(u.href) < 0) found.push(u.href);
      } catch (e) {}
    });
    return found.length === 1 ? found[0] : "";
  }
  /* PDF না এলে: পাতার ভেতরের লিংক একবার অনুসরণ, না পেলে কারণ জানানো */
  function notPdf(b, url, deeper) {
    var html = new TextDecoder().decode(b.slice(0, 2000000));
    if (driveId(url) || /drive\.(usercontent\.)?google\.com/.test(url)) throw new Error("Drive থেকে PDF আসেনি (ফাইলটা “যাদের লিংক আছে তারা দেখতে পারবে” করা আছে কি?)");
    if (!/<(!doctype html|html|head|body)/i.test(html)) throw new Error("এই লিংকের ফাইলটা PDF নয়");
    var next = deeper ? pageLink(html, url) : "";
    if (!next) throw new Error(WEBPAGE);
    return loadUrl(directUrl(next), false);
  }
  function loadUrl(url, deeper) {
    var pf = plug("PdfFetch"), C = window.Capacitor;
    status("PDF নামানো হচ্ছে…");
    if (pf && C && C.convertFileSrc) {
      return pf.fetch({ url: url }).then(function (r) {
        if (r.size < 100) throw new Error("ফাইল ফাঁকা এল");
        return fetch(C.convertFileSrc("file://" + r.path), { cache: "no-store" }).then(function (x) { return x.arrayBuffer(); }).then(function (b) {
          var at = r.url || url;
          if (!isPdf(b)) return notPdf(b, at, deeper);
          var nm = dispName(r.disposition) || at.split("?")[0].split("/").pop() || "";
          return { buf: b, name: cleanName(nm) };
        });
      });
    }
    return fetch(url).then(function (x) {
      if (!x.ok) throw new Error("সার্ভার জবাব: " + x.status);
      return x.arrayBuffer().then(function (b) {
        var at = x.url || url;
        if (!isPdf(b)) return notPdf(b, at, deeper);
        return { buf: b, name: cleanName(dispName(x.headers.get("content-disposition")) || at.split("?")[0].split("/").pop()) };
      });
    }, function (e) {
      throw new Error("এই লিংক সরাসরি নামানো যায়নি (ব্রাউজার আটকাচ্ছে)। অ্যাপ (APK) থেকে চেষ্টা করুন, অথবা PDF ফোনে নামিয়ে “ফোন থেকে PDF বাছুন” চাপুন। (" + e.message + ")");
    });
  }
  function getBytes(src) {
    if (src.file) return src.file.arrayBuffer().then(function (b) { return { buf: b, name: cleanName(src.file.name) }; });
    return new Promise(function (ok) { ok(directUrl(src.url)); }).then(function (u) { return loadUrl(u, true); });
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
      status("পৃষ্ঠা " + bn(doneCnt) + " / " + bn(cnt) + " সম্পন্ন · " + bn(el) + " সে গেছে" + (doneCnt ? " · বাকি আনুমানিক " + bn(Math.floor(left / 60)) + " মি " + bn(left % 60) + " সে" : "") + " · ছবি তৈরি " + bn(rendCnt) + " · পথ: সাইট-কোড " + bn(pathCnt.site) + ", PDF " + bn(pathCnt.pdf) + ", আঁকা " + bn(pathCnt.canvas) + (p2jErr ? " · সাইট-কোড ত্রুটি: " + p2jErr : "") + (Object.keys(retrying).length ? " · ⏳ " + bn(Object.keys(retrying).length) + "টি পৃষ্ঠা আবার চেষ্টা চলছে" : ""));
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
      if (!plug("SiteOcr")) throw new Error("OCR শুধু অ্যাপে (APK) চলে");
      var b64 = du.indexOf(",") >= 0 ? du.split(",")[1] : du, err = null;
      for (var k = 0; k < 3 && !stp(); k++) {
        try { var r = await ol(function () { return plug("SiteOcr").ocr({ b64: b64, name: siteName[n] && !ext ? siteName[n] : "page-" + n + "." + (ext || "jpg") }); }); var t = String(r && r.text || "").trim(); if (t) return t; err = null; }
        catch (e) { err = e; }
        await new Promise(function (z) { setTimeout(z, 2000 * (k + 1)); });
      }
      if (err || stp()) throw err || new Error("থামানো হয়েছে");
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
      } catch (e) { if (e && e.fatal) throw e; lastErr[n] = "পৃষ্ঠা " + bn(n) + ": " + (e && e.message || e); return null; }
    }
    /* কোনো পৃষ্ঠা যেন বাদ না পড়ে: ব্যর্থ হলে বারবার (বাড়তে থাকা বিরতিতে, সর্বোচ্চ ৩০ দফা) চেষ্টা; তবু না হলে সেখানেই থেমে নোটে সেভ রাখে, পরে সেখান থেকে চলে */
    async function oneRetry(n) {
      for (var a = 0; ; a++) {
        var t = await one(n);
        if (t !== null) { delete retrying[n]; return t; }
        if (stp() || a >= 30) { delete retrying[n]; failMsg = failMsg || lastErr[n] || ("পৃষ্ঠা " + bn(n) + " পড়া যায়নি"); return null; }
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
    if (!o.raw) throw new Error("এই ফাইল থেকে ছবি বানানো যায়নি");
    var base = String(o.title).replace(/[^\p{L}\p{M}\p{N}\u200c\u200d ._-]+/gu, " ").replace(/\s+/g, " ").trim() || "pdf", bad = false;
    var m = await import(new URL("data/p2j/pdf.js", document.baseURI).href), rf = new File([o.raw], "book.pdf", { type: "application/pdf" });
    function tick() { var el = Math.round((Date.now() - t0) / 1000); status("ছবি তৈরি " + bn(done) + " / " + bn(cnt) + " · " + bn(el) + " সে গেছে"); }
    var tk = setInterval(function () { if (run && !run.stop) tick(); }, 500); tick();
    async function worker() {
      while (!run.stop && !bad) {
        var k = nx++; if (k > total) return;
        var pg = null, err = null;
        /* কোনো পৃষ্ঠা বাদ যাবে না: ব্যর্থ হলে আবার চেষ্টা */
        for (var a = 0; a < 8 && !run.stop; a++) {
          try { pg = await m.convertPdf(rf, { dpi: 150, quality: 0.8, range: String(k) }); if (pg && pg[0]) break; err = new Error("ছবি হয়নি"); pg = null; } catch (e) { err = e; pg = null; }
          await sleepMs(1000 * (a + 1));
        }
        if (!pg) { if (run.stop) return; failMsg = failMsg || "পৃষ্ঠা " + bn(k) + ": " + (err && err.message || err); bad = true; return; }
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
    c.innerHTML = '<div class="po-bk"><b></b><span class="po-bs"></span>' + (meth === "img" ? '<div class="po-hb"><button type="button" class="po-hall" hidden>⬇ সব ছবি ডাউনলোড</button><button type="button" class="po-hzip" hidden>🗜 ZIP</button></div>' : '<button type="button" class="po-bn" hidden>📒 নোটে যান</button>') + '</div><div class="' + (meth === "img" ? "po-grid" : "po-cards") + '"></div>';
    c.querySelector("b").textContent = title; runBs(meth === "img" ? "ছবি তৈরি হচ্ছে…" : "লেখা বের হচ্ছে…");
    $(".po-view").scrollTop = 0;
  }
  function runBs(t) { var e = $(".po-cur .po-bs"); if (e) e.textContent = " — " + t; }
  function runNote(id) { var b = $(".po-cur .po-bn"); if (!b || !id) return; b.hidden = false; b.onclick = function () { location.hash = "#note/" + id; }; }
  function copyText(t, btn) {
    function ok() { var o = btn.textContent; btn.textContent = "✅ কপি হয়েছে"; setTimeout(function () { btn.textContent = o; }, 1600); }
    function fb() { try { var a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); ok(); } catch (e) {} }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(ok, fb); return; } } catch (e) {}
    fb();
  }
  function runCard(n, text, thumb) {
    var g = $(".po-cur .po-cards"); if (!g) return; rv.cnt++;
    var d = document.createElement("div"); d.className = "po-cd"; d.dataset.k = n;
    d.innerHTML = '<div class="po-ch"><b class="po-cn"></b><span class="po-cl"></span><button type="button" class="po-cp">কপি</button></div><div class="po-cb"><img alt="" hidden><div class="po-ct"></div></div>';
    d.querySelector(".po-cn").textContent = "পৃষ্ঠা " + bn(n);
    d.querySelector(".po-cl").textContent = text ? bn(text.length) + " অক্ষর" : "";
    d.querySelector(".po-ct").textContent = text || "(এই পৃষ্ঠায় লেখা পাওয়া যায়নি)";
    d.querySelector(".po-cp").onclick = function () { copyText(text || "", this); };
    insertSorted(g, d, n);
    if (thumb) {
      var im = d.querySelector("img"), tok = vw.tok;
      thumbQ = thumbQ.then(async function () {
        try { if (tok !== vw.tok || !d.isConnected) return; var t = await mkThumb(await (await fetch(thumb)).blob(), 220); if (!t) return; var u = URL.createObjectURL(t); vw.urls.push(u); im.src = u; im.hidden = false; } catch (e) {}
      });
    }
    runBs(bn(rv.cnt) + " পৃষ্ঠার লেখা বের হয়েছে — নোটে সেভ হচ্ছে");
  }
  function runTile(k, name, blob) {
    var g = $(".po-cur .po-grid"); if (!g) return; rv.cnt++;
    var d = document.createElement("div"); d.className = "po-tl"; d.dataset.k = k;
    d.innerHTML = '<img alt=""><span class="po-tnm"></span><button type="button" class="po-td">⬇ ডাউনলোড</button>';
    d.children[1].textContent = name;
    d.lastChild.onclick = function () {
      var b = this; b.disabled = true;
      saveOut(blob, name).then(function () { b.textContent = "✅ সেভ হয়েছে"; }, function () { b.textContent = "⚠ হয়নি"; }).then(function () { setTimeout(function () { b.disabled = false; b.textContent = "⬇ ডাউনলোড"; }, 2200); });
    };
    insertSorted(g, d, k);
    var tok = vw.tok;
    thumbQ = thumbQ.then(async function () {
      try { if (tok !== vw.tok || !d.isConnected) return; var t = await mkThumb(blob, 260), u = URL.createObjectURL(t || blob); vw.urls.push(u); d.firstChild.src = u; } catch (e) {}
    });
    runBs(bn(rv.cnt) + "টি ছবি তৈরি");
  }
  async function dlAll(items, btn) {
    if (btn.disabled) return; btn.disabled = true; var o = btn.textContent, bad = 0;
    for (var i = 0; i < items.length; i++) { btn.textContent = "⬇ " + bn(i + 1) + " / " + bn(items.length); try { await saveOut(items[i].blob, items[i].name); } catch (e) { bad++; } await sleepMs(60); }
    btn.textContent = bad ? "⚠ " + bn(bad) + "টি হয়নি" : "✅ সব সেভ হয়েছে"; setTimeout(function () { btn.disabled = false; btn.textContent = o; }, 3000);
  }
  function runImgReady(items, base) {
    var h = $(".po-cur .po-bk"); if (!h || !items.length) return;
    var a = h.querySelector(".po-hall"), z = h.querySelector(".po-hzip"); if (!a || !z) return;
    a.hidden = z.hidden = false; a.onclick = function () { dlAll(items, this); };
    z.onclick = async function () { var b = this, o = b.textContent; b.disabled = true; b.textContent = "ZIP বানানো হচ্ছে…"; try { await saveOut(await zipBlobs(items), base + ".zip"); b.textContent = "✅ ZIP সেভ হয়েছে"; } catch (e) { b.textContent = "⚠ হয়নি"; } setTimeout(function () { b.disabled = false; b.textContent = o; }, 3000); };
  }
  /* শেষ হওয়া বই নিচের সারিতে (ব্যাচে); ছবির বইয়ে গ্রিডটা সারির ভেতরে "ছবিগুলো দেখুন"-এ সরে যায় */
  function runDone(title, state, noteId, info, items) {
    var dn = $(".po-done"); if (!dn || !rv || !rv.batch) return;
    var r = document.createElement("div"); r.className = "po-dr " + state;
    r.innerHTML = '<div class="po-drh"><span class="po-dt"></span><button type="button" class="po-dgo" hidden>📒 নোটে যান</button></div>';
    r.querySelector(".po-dt").textContent = (state === "ok" ? "✅ " : state === "skip" ? "⏭ " : "⚠ ") + title + (info ? " — " + info : "");
    var b = r.querySelector(".po-dgo");
    if (items && items.length) {
      b.hidden = false; b.textContent = "⬇ সব ছবি"; b.onclick = function () { dlAll(items, this); };
      var g = $(".po-cur .po-grid");
      if (g) { var dt = document.createElement("details"), sm = document.createElement("summary"), gh = document.createElement("div"); sm.textContent = "ছবিগুলো দেখুন"; gh.className = "po-gh"; gh.appendChild(g); dt.appendChild(sm); dt.appendChild(gh); r.appendChild(dt); }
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
    v.innerHTML = '<div class="po-ph">লোড হচ্ছে…</div>';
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
    } catch (e) { if (tok === vw.tok) { vw.kind = ""; v.innerHTML = '<div class="po-ph">⚠ দেখানো যায়নি: ' + esc(e && e.message || e) + "</div>"; } }
  }
  async function vwThumbs(f, tok) {
    var v = $(".po-view"); vw.kind = "multi"; v.className = "po-view po-strip";
    f.forEach(function (x, i) { var d = document.createElement("div"); d.className = "po-pgbox po-th"; d.innerHTML = '<div class="po-cv"></div><span class="po-tn"></span>'; d.lastChild.textContent = bn(i + 1) + ". " + cleanName(x.name); v.appendChild(d); });
    vwMsg(bn(f.length) + "টি PDF — একটার পাশে আরেকটা (প্রতিটির প্রথম পৃষ্ঠা)");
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
        card.firstChild.appendChild(cv); card.lastChild.textContent = bn(i + 1) + ". " + cleanName(f[i].name) + " · " + bn(np) + " পৃষ্ঠা";
      } catch (e) { if (card) card.lastChild.textContent = bn(i + 1) + ". " + cleanName(f[i].name) + " (দেখা যায়নি)"; }
    }
  }
  function vwRefresh() {
    var v = $(".po-view"); if (!v || run) return; vwClear();
    var f = pickedFiles(), url = $(".po-url").value.trim(), tok = vw.tok, isI = f.length && /^image\//.test(f[0].type || "");
    if (!f.length && !url) { v.innerHTML = '<div class="po-ph">নিচের “PDF বা ছবি বাছুন” চেপে ফাইল বাছুন, অথবা উপরে লিংক দিন।<br>বাছা ফাইল এখানে দেখা যাবে</div>'; return; }
    if (isI) {
      vw.kind = "img"; vw.total = f.length; v.className = "po-view po-strip" + (f.length > 1 ? "" : " one");
      f.forEach(function (x, i) { var u = URL.createObjectURL(x), d = document.createElement("div"); vw.urls.push(u); d.className = "po-pgbox"; d.setAttribute("data-p", i + 1); d.innerHTML = '<img decoding="async" alt=""><span class="po-pn">' + bn(i + 1) + "</span>"; d.firstChild.src = u; v.appendChild(d); });
      pvUpdate(); return;
    }
    if (f.length > 1) { vwThumbs(f, tok); return; }
    vwPdf(f[0] ? { file: f[0] } : { url: url }, tok);
  }
  function pvReset() { vwRefresh(); }
  function vwMark(a, b) {
    var v = $(".po-view"); Array.prototype.forEach.call(v.querySelectorAll(".sel"), function (e) { e.classList.remove("sel"); });
    if (!(a >= 1)) return; b = Math.min(b, vw.total);
    for (var n = a; n <= b; n++) { var e = v.children[n - 1]; if (e) e.classList.add("sel"); }
  }
  function vwFocus(n, tail) {
    if (!vw.total) return;
    if (n > vw.total) { vwMsg("এই বইয়ে মোট " + bn(vw.total) + " পৃষ্ঠা; " + bn(n) + " নম্বর নেই"); return; }
    var v = $(".po-view"), bx = v.children[n - 1];
    if (bx) { if (vw.kind === "img") v.scrollLeft = bx.offsetLeft - 8; else v.scrollTop = Math.max(0, bx.offsetTop - 4); }
    vwMsg("পৃষ্ঠা " + bn(n) + " / " + bn(vw.total) + (tail || ""));
  }
  /* কোন ধরন/বাক্স বাছা, সে অনুযায়ী দেখার জায়গায় ওই পৃষ্ঠায় যাওয়া ও বাছা অংশ চিহ্নিত করা */
  function pvUpdate(which) {
    if (!box || !$(".po-view")) return;
    var sc = scopeVal();
    if (vw.kind !== "pdf" && vw.kind !== "img") return;
    if (sc === "all") { vwMark(0, 0); vwMsg("মোট " + bn(vw.total) + " পৃষ্ঠা"); return; }
    if (sc === "one") { var o = parseInt($(".po-s1").value, 10), n = o >= 1 ? o : 1; vwMark(n, n); vwFocus(n); return; }
    var a = parseInt($(".po-r1").value, 10), b = parseInt($(".po-r2").value, 10), ok = a >= 1 && b >= a, tail = ok ? " (" + bn(a) + " থেকে " + bn(b) + ")" : "";
    var n2 = which === "r2" && b >= 1 ? b : a >= 1 ? a : 1; pv.cur = n2;
    if (ok) vwMark(a, b); else vwMark(n2, n2);
    vwFocus(n2, tail);
  }
  /* মাঝের তীর: শুরু ও শেষ পৃষ্ঠার মাঝের পৃষ্ঠাগুলো এক এক করে দেখা */
  function pvStep(d) {
    var a = parseInt($(".po-r1").value, 10), b = parseInt($(".po-r2").value, 10);
    if (!(a >= 1 && b >= a)) { vwMsg("তীর দিয়ে দেখতে দুই বাক্সেই পৃষ্ঠার নম্বর দিন (শেষ ≥ শুরু)"); return; }
    var c = pv.cur >= a && pv.cur <= b ? pv.cur : a; c = Math.min(b, Math.max(a, c + d)); pv.cur = c;
    vwMark(a, b); vwFocus(c, " (" + bn(a) + " থেকে " + bn(b) + ")");
  }
  /* পাতার উচ্চতা: ওপরের লিংক-ঘর থেকে নিচের নেভিগেশন বার পর্যন্ত; মাঝে দেখার জায়গা বাড়ে-কমে, বাকি অপশন নিচে আটকে থাকে */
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
    var url = $(".po-url").value.trim(), files = pickedFiles(), file = files[0] || null, isImg = !!(file && /^image\//.test(file.type || ""));
    if (!url && !file) { status("লিংক দিন অথবা PDF/ছবি বাছুন", true); return; }
    var batch = !isImg && files.length > 1;
    var scope = batch ? "all" : scopeVal(), meth = methVal(), q1 = parseInt(scope === "rng" ? $(".po-r1").value : $(".po-s1").value, 10), q2 = parseInt($(".po-r2").value, 10);
    if (scope !== "all" && !(q1 >= 1)) { status("পৃষ্ঠার নম্বর দিন", true); return; }
    if (scope === "rng" && !(q2 >= q1)) { status("শেষ পৃষ্ঠা শুরুর পৃষ্ঠার সমান বা বড় হতে হবে", true); return; }
    if (scope === "one") q2 = q1;
    if (meth === "img" && isImg) { status("এটা ছবি-ই; “শুধু PDF → JPG” PDF-এর জন্য", true); return; }
    run = { stop: false }; runStart(batch, files.length);
    $(".po-bar i").style.width = "0%";
    $(".po-go").hidden = true; $(".po-stop").hidden = false; $(".po-open").hidden = true; $(".po-zip").hidden = true; lastImgs = null; $(".po-reset").hidden = true;
    var keep = plug("OfflineAudio");
    function awake(on, t) { try { keep && keep.prebuild({ on: on, text: t || "PDF থেকে নোট তৈরি হচ্ছে" }); } catch (e) {} }
    var wl = null; try { navigator.wakeLock && navigator.wakeLock.request("screen").then(function (l) { wl = l; }, function () {}); } catch (e) {}
    awake(true);
    function finish() { pref = ""; awake(false); try { wl && wl.release(); } catch (e) {} run = null; $(".po-go").hidden = false; $(".po-stop").hidden = true; $(".po-reset").hidden = false; }
    status("প্রস্তুত হচ্ছে…");

    /* একটি বই (PDF/ছবির সেট/লিংক) প্রক্রিয়া; ফল r ফেরত */
    function core(f) {
      var rawBuf = null;
      return (isImg ? Promise.resolve({ name: cleanName(file.name.replace(/\.[a-z0-9]+$/i, "")) }) : getBytes({ url: f ? "" : url, file: f })).then(function (src) {
        status("লাইব্রেরি আনা হচ্ছে…");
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
                if (q1 > pdf.numPages) throw new Error("এই বইয়ে মোট " + bn(pdf.numPages) + " পৃষ্ঠা; " + bn(q1) + " নম্বর পৃষ্ঠা নেই");
                q2 = Math.min(q2, pdf.numPages); title = title + " (পৃষ্ঠা " + bn(q1) + (q2 > q1 ? "–" + bn(q2) : "") + ")";
              }
              var j = { pdf: pdf, raw: rawBuf, from: part ? q1 : 1, to: part ? q2 : 0, part: part, meth: meth, text: title + "\n", title: title, noteId: "" };
              if (batch && meth !== "img" && old && old.ocr && old.ocr.done && old.ocr.total === pdf.numPages) { j.skip = true; j.noteId = old.id; return j; }
              if (!part && meth !== "img" && old && old.ocr && old.ocr.total === pdf.numPages && old.ocr.next > 1 && old.ocr.next <= pdf.numPages && (batch || confirm("“" + title + "” আগে পৃষ্ঠা " + bn(old.ocr.next - 1) + " পর্যন্ত হয়েছিল। সেখান থেকে চালিয়ে যাবেন? (না চাপলে নতুন করে শুরু)"))) {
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
      runBs(r.img ? (r.n && r.n === r.cnt ? "✅ " + bn(r.n) + "টি ছবি তৈরি — ডাউনলোড করুন" : "⚠ " + bn(r.n || 0) + "/" + bn(r.cnt) + "টি ছবি") : r.fin ? "✅ শেষ — লেখা নোটে সেভ হয়েছে" : "⏸ এ পর্যন্ত যা হয়েছে নোটে সেভ আছে");
      var m = Math.floor(r.secs / 60), sc = r.secs % 60;
      if (r.img) {
        if (r.n && r.n === r.cnt) { $(".po-bar i").style.width = "100%"; status("✅ " + bn(r.n) + "টি ছবি তৈরি হয়েছে (" + bn(m) + " মি " + bn(sc) + " সে) — ওপরে স্ক্রল করে দেখুন; ডাউনলোড করতে ছবির নিচের বাটন বা “সব ছবি ডাউনলোড” চাপুন"); }
        else if (r.n) status("⚠ " + bn(r.n) + "/" + bn(r.cnt) + "টি ছবি হয়েছে" + (r.err ? "। " + r.err : "। থামানো হয়েছে") + " — যেগুলো হয়েছে সেগুলো ডাউনলোড করা যাবে", !!r.err);
        else status("⚠ " + (r.err || "কোনো ছবি হয়নি"), true);
        $(".po-zip").hidden = true;
        return;
      }
      if (r.fin) { $(".po-bar i").style.width = "100%"; status("✅ শেষ — “" + r.title + "” নামে নোটে সেভ হয়েছে (" + bn(r.cnt) + " পৃষ্ঠা, " + bn(m) + " মি " + bn(sc) + " সে" + (r.conv ? "; ছবি তৈরি শেষ " + bn(r.conv) + " সে-তে" : "") + ")"); }
      else if (r.err) status("⚠ থেমে গেছে — " + r.err + "। পৃষ্ঠা " + bn(r.next - 1) + " পর্যন্ত হয়েছে; একটু পরে আবার শুরু করুন।", true);
      else status("থামানো হয়েছে — পৃষ্ঠা " + bn(r.next - 1) + " পর্যন্ত নোটে সেভ আছে। একই নাম ও লিংক দিয়ে আবার শুরু করলে বাকি থেকে চলবে।");
      $(".po-open").textContent = "📝 নোটটি খুলুন"; $(".po-open").hidden = !r.noteId; $(".po-open").onclick = function () { location.hash = "#note/" + r.noteId; };
    }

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
          if (r.skip) { skipN++; if (r.noteId) noteN++; runDone(tt, "skip", r.noteId, "আগেই করা ছিল"); }
          else if (good) { okN++; if (!r.img) noteN++; runBs("✅ শেষ"); runDone(tt, "ok", r.img ? "" : r.noteId, r.img ? bn(r.n) + "টি ছবি তৈরি" : bn(r.cnt) + " পৃষ্ঠা নোটে সেভ", r.items); }
          else { bad.push(cleanName(files[k].name) + (r.err ? " (" + r.err + ")" : run.stop ? " (থামানো)" : "")); if (!r.img && r.noteId) noteN++; runDone(tt, "bad", r.img ? "" : r.noteId, r.err || (run.stop ? "থামানো হয়েছে" : "শেষ হয়নি"), r.items); }
        } catch (e) { bad.push(cleanName(files[k].name) + " (" + String(e && e.message || e).slice(0, 80) + ")"); runDone(cleanName(files[k].name), "bad", "", String(e && e.message || e).slice(0, 80)); }
      }
      pref = ""; $(".po-bar i").style.width = (k >= tot ? "100%" : "0%");
      var left = tot - k;
      if (noteN && meth !== "img") { var oo = $(".po-open"); oo.textContent = "📒 সব নোট দেখুন"; oo.hidden = false; oo.onclick = function () { location.hash = "#note"; }; }
      status((bad.length || left ? "⚠ " : "✅ ") + bn(tot) + "টির মধ্যে " + bn(okN) + "টি " + (meth === "img" ? "ছবি তৈরি" : "নিজের নামের আলাদা নোটে সেভ") + (skipN ? ", " + bn(skipN) + "টি আগেই করা ছিল (বাদ)" : "") + (left ? ", " + bn(left) + "টি বাকি (থামানো হয়েছে; আবার শুরু করলে বাকিগুলো চলবে)" : "") + (bad.length ? ". সমস্যা: " + bad.join("; ") : ""), !!(bad.length));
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
      '<input class="po-url" type="url" inputmode="url" placeholder="লিংক দিন" autocomplete="off">' +
      '<div class="po-vwrap"><div class="po-view"></div><div class="po-pc" hidden></div></div>' +
      '<div class="po-dock"><div class="po-row"><input class="po-file" type="file" accept="application/pdf,.pdf,image/*" multiple hidden><button type="button" class="po-pick">📄 PDF বা ছবি বাছুন</button></div><div class="po-fn"></div>' +
      '<div class="po-opt"><label>কোন পৃষ্ঠা</label><div class="po-sc">' +
      '<div class="po-rd po-rdall"><label><input type="radio" name="poScope" value="all" checked> পুরো বই</label></div>' +
      '<div class="po-rd po-rdone"><label><input type="radio" name="poScope" value="one"> ১ পৃষ্ঠা</label><input class="po-num po-s1" type="number" inputmode="numeric" min="1" placeholder="নং"></div>' +
      '<div class="po-rd po-rdrng"><label><input type="radio" name="poScope" value="rng"> পৃষ্ঠা:</label><input class="po-num po-r1" type="number" inputmode="numeric" min="1" placeholder="শুরু"><span class="po-arw"><button type="button" class="po-ar po-arl" aria-label="আগের পৃষ্ঠা">‹</button><button type="button" class="po-ar po-arr" aria-label="পরের পৃষ্ঠা">›</button></span><input class="po-num po-r2" type="number" inputmode="numeric" min="1" placeholder="শেষ"></div>' +
      '</div>' +
      '<label>পদ্ধতি</label><div class="po-meth"><label class="po-rd"><input type="radio" name="poMeth" value="img"> PDF to JPG</label><label class="po-rd"><input type="radio" name="poMeth" value="jpg" checked> PDF/JPG to TEXT</label></div></div>' +
      '<div class="po-bar"><i></i></div><div class="po-st"></div>' +
      '<button type="button" class="po-open" hidden>📝 নোটটি খুলুন</button><button type="button" class="po-zip" hidden>🗜 ZIP বানিয়েও সেভ করুন</button>' +
      '<div class="po-act"><button type="button" class="po-go">▶ শুরু করুন</button><button type="button" class="po-stop" hidden>⏹ থামান ও এ পর্যন্ত সেভ করুন</button><button type="button" class="po-reset">🔄 রিসেট</button></div>' +
      '</div></div>';
    $(".po-pick").onclick = function () { $(".po-file").click(); };
    $(".po-url").onchange = function () { vwRefresh(); pvUpdate(); };
    $(".po-url").onkeydown = function (e) { if (e.key === "Enter") this.blur(); };
    window.addEventListener("resize", fit); try { window.visualViewport && window.visualViewport.addEventListener("resize", fit); } catch (e) {}
    vwRefresh();
    function picked(inp) {
      sel = Array.prototype.slice.call(inp.files || []);
      var f = pickedFiles(), isI = f.length && /^image\//.test(f[0].type || "");
      $(".po-fn").textContent = !f.length ? (sel.length ? "এখানে কোনো PDF/ছবি নেই" : "") : isI && f.length > 1 ? bn(f.length) + "টি ছবি (নামের ক্রমে পৃষ্ঠা)" : f.length > 1 ? bn(f.length) + "টি PDF — প্রতিটি আলাদা বই, নিজের নামে আলাদা নোটে, একটার পর একটা" : f[0].name;
      $(".po-sc").style.opacity = f.length > 1 && !isI ? ".4" : ""; pvReset(); pvUpdate();
    }
    $(".po-file").onchange = function () { picked(this); };
    try { localStorage.removeItem("drPoGk"); localStorage.removeItem("drPoEng"); } catch (e) {}
    function rdSel(v) { var r = box.querySelector('input[name="poScope"][value="' + v + '"]'); if (r && !r.checked) r.checked = true; }
    Array.prototype.forEach.call(box.querySelectorAll('input[name="poScope"]'), function (r) { r.onchange = function () { pvUpdate(); }; });
    $(".po-s1").onfocus = $(".po-s1").oninput = function () { rdSel("one"); pvUpdate(); };
    $(".po-r1").onfocus = $(".po-r1").oninput = function () { rdSel("rng"); pv.cur = 0; pvUpdate("r1"); };
    $(".po-r2").onfocus = $(".po-r2").oninput = function () { rdSel("rng"); pv.cur = 0; pvUpdate("r2"); };
    $(".po-arl").onclick = function () { rdSel("rng"); pvStep(-1); };
    $(".po-arr").onclick = function () { rdSel("rng"); pvStep(1); };
    Array.prototype.forEach.call(box.querySelectorAll(".po-sc .po-rd"), function (d) { d.onclick = function (e) { var t = e.target; if (t.tagName === "INPUT" || t.tagName === "BUTTON" || t.tagName === "LABEL") return; var r = d.querySelector('input[type=radio]'); if (r) { r.checked = true; pvUpdate(); } }; });
    pvUpdate();
    /* রিসেট: লিংক, বাছাই-করা ফাইল, অগ্রগতি, ফল সব সাফ; চলার সময় নয় */
    $(".po-reset").onclick = function () {
      if (run) return;
      $(".po-url").value = ""; $(".po-file").value = ""; sel = []; $(".po-fn").textContent = ""; $(".po-bar i").style.width = "0%";
      status(""); $(".po-open").hidden = true; $(".po-zip").hidden = true; lastImgs = null; var ra = box.querySelector('input[name="poScope"][value="all"]'); if (ra) ra.checked = true; $(".po-s1").value = $(".po-r1").value = $(".po-r2").value = ""; pvReset(); var rr = box.querySelector('input[name="poMeth"][value="jpg"]'); if (rr) rr.checked = true; pvUpdate();
    };
    $(".po-zip").onclick = async function () {
      if (!lastImgs || !lastImgs.length || run) return; var b = this; b.disabled = true; status("ZIP বানানো হচ্ছে…");
      try { var nm = lastBase + ".zip"; await saveOut(await zipBlobs(lastImgs), nm); status("✅ ZIP সেভ হয়েছে — “" + nm + "” (Downloads › DailyRuqyah)"); } catch (e) { status("⚠ ZIP হয়নি: " + (e && e.message || e), true); }
      b.disabled = false;
    };
    $(".po-go").onclick = start;
    $(".po-stop").onclick = function () { if (run && !run.stop) { run.stop = true; status("থামানো হচ্ছে…"); try { run.onStop && run.onStop(); } catch (e) {} } };
  }

  /* অ্যাপের নিজের পাতা (#pdfocr): app.js-এর route() এটা খোলে; নেভিগেশন ও ফোনের ব্যাক বাটন Daily Note-এর মতোই */
  window.DRPDFOCR = { show: show };
  if (/^#pdfocr/.test(location.hash || "")) { var h0 = document.getElementById("drPdfOcr"); if (h0 && !h0.hidden) show(); }
})();
