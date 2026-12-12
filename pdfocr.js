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
  function status(t, err) { var e = $(".po-st"); e.textContent = t; e.className = "po-st" + (err ? " err" : ""); }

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
  function getBytes(src) {
    if (src.file) return src.file.arrayBuffer().then(function (b) { return { buf: b, name: cleanName(src.file.name) }; });
    var url = directUrl(src.url), pf = plug("PdfFetch"), C = window.Capacitor;
    if (pf && C && C.convertFileSrc) {
      status("PDF নামানো হচ্ছে…");
      return pf.fetch({ url: url }).then(function (r) {
        if (r.size < 100) throw new Error("ফাইল ফাঁকা এল");
        return fetch(C.convertFileSrc("file://" + r.path)).then(function (x) { return x.arrayBuffer(); }).then(function (b) {
          var head = new Uint8Array(b.slice(0, 5)), isPdf = String.fromCharCode.apply(null, head) === "%PDF-";
          if (!isPdf) throw new Error("এই লিংক থেকে PDF আসেনি (ফাইলটা “যাদের লিংক আছে তারা দেখতে পারবে” করা আছে কি?)");
          var nm = dispName(r.disposition) || decodeURIComponent((r.url || url).split("?")[0].split("/").pop() || "");
          return { buf: b, name: cleanName(nm) };
        });
      });
    }
    status("PDF নামানো হচ্ছে…");
    return fetch(url).then(function (x) {
      if (!x.ok) throw new Error("সার্ভার জবাব: " + x.status);
      return x.arrayBuffer().then(function (b) { return { buf: b, name: cleanName(dispName(x.headers.get("content-disposition")) || url.split("?")[0].split("/").pop()) }; });
    }).catch(function (e) {
      throw new Error("এই লিংক সরাসরি নামানো যায়নি (ব্রাউজার আটকাচ্ছে)। অ্যাপ (APK) থেকে চেষ্টা করুন, অথবা PDF ফোনে নামিয়ে “ফোন থেকে PDF বাছুন” চাপুন। (" + e.message + ")");
    });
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
    var rendCnt = 0;
    var useLayer = true, res = {}, nextSave = o.from, doneCnt = 0, lastSaved = o.from, t0 = Date.now();
    function save(next, done) {
      return window.DRNOTE.put({ id: noteId || undefined, title: title, text: text, ocr: o.part ? undefined : { total: total, next: next, lang: "ara+ben+eng", done: !!done } }).then(function (id) { noteId = id; });
    }
    function flush() { while (res[nextSave] !== undefined) { text += "\n\n" + res[nextSave]; delete res[nextSave]; nextSave++; } }
    var parallel = 99, tConv = 0, cnt = total - o.from + 1;
    function tick() {
      var el = Math.round((Date.now() - t0) / 1000), left = doneCnt ? Math.round(el / doneCnt * (cnt - doneCnt)) : 0;
      status("পৃষ্ঠা " + bn(doneCnt) + " / " + bn(cnt) + " সম্পন্ন · " + bn(el) + " সে গেছে" + (doneCnt ? " · বাকি আনুমানিক " + bn(Math.floor(left / 60)) + " মি " + bn(left % 60) + " সে" : "") + (o.meth === "pdf" ? "" : " · ছবি তৈরি " + bn(rendCnt)) + " · পথ: " + (o.meth === "pdf" ? "সরাসরি PDF " + bn(pathCnt.pdf) : "সাইট-কোড " + bn(pathCnt.site) + ", PDF " + bn(pathCnt.pdf) + ", আঁকা " + bn(pathCnt.canvas)) + (p2jErr ? " · সাইট-কোড ত্রুটি: " + p2jErr : ""));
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
      for (var k = 0; k < 3 && !run.stop; k++) {
        try { var r = await ol(function () { return plug("SiteOcr").ocr({ b64: b64, name: siteName[n] && !ext ? siteName[n] : "page-" + n + "." + (ext || "jpg") }); }); var t = String(r && r.text || "").trim(); if (t) return t; err = null; }
        catch (e) { err = e; }
        await new Promise(function (z) { setTimeout(z, 2000 * (k + 1)); });
      }
      if (err || run.stop) throw err || new Error("থামানো হয়েছে");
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
        if (!t && o.meth !== "pdf") {
          try { var sj = await rl(function () { return siteJpg(n); }); if (sj) { rendCnt++; if (rendCnt === cnt) tConv = Math.round((Date.now() - t0) / 1000); barUp(); pathCnt.site++; t = await onl(sj, n); } } catch (e) { if (run.stop) throw e; t = ""; p2jErr = p2jErr || String(e && e.message || e).slice(0, 90); }
        }
        if (!t) {
          try { var pb = await rl(function () { return pagePdf(n); }); if (pb) { pathCnt.pdf++; t = await onl(pb, n, "pdf"); } } catch (e) { if (run.stop) throw e; t = ""; }
        }
        if (!t) {
          var du = await rl(async function () { var c0 = await renderCanvas(pg); var u = c0.toDataURL("image/jpeg", 0.85); c0.width = c0.height = 0; return u; });
          rendCnt++; pathCnt.canvas++; barUp(); t = await onl(du, n);
        }
        pg.cleanup(); return t;
      } catch (e) { if (e && e.fatal) throw e; failMsg = failMsg || "পৃষ্ঠা " + bn(n) + ": " + (e && e.message || e); return null; }
    }
    /* একসাথে কয়েকটা পৃষ্ঠা; কোনো পৃষ্ঠা না পড়া গেলে সেখানেই থামে, যেন পরে সেখান থেকে চালানো যায় */
    var inflight = new Set(), n = o.from;
    function barUp() { /* অগ্রগতি = শেষ হওয়া পৃষ্ঠার সংখ্যা (ক্রম নির্বিশেষে); অনলাইনে ছবি বানানোও কিছুটা ধরা হয় */
      var all = Math.max(1, total - o.from + 1), pc = (rendCnt * 0.2 + doneCnt * 0.8) / all;
      $(".po-bar i").style.width = Math.min(99, Math.round(pc * 100)) + "%";
    }
    function launch(n) {
      var p = one(n).then(function (t) {
        if (t === null) { run.stop = true; inflight.delete(p); return; }
        res[n] = t; doneCnt++; flush();
        barUp(); tick();
        inflight.delete(p);
        if (nextSave - lastSaved >= 3) { lastSaved = nextSave; return save(nextSave); }
      });
      inflight.add(p); return p;
    }
    tkr = setInterval(function () { if (run && !run.stop) tick(); }, 500); tick();
    while (n <= total && !run.stop) {
      while (inflight.size >= parallel + 1) await Promise.race(Array.from(inflight));
      launch(n); n++;
    }
    await Promise.all(Array.from(inflight)); flush(); clearInterval(tkr);
    var fin = nextSave > total;
    if (noteId || nextSave > o.from) await save(nextSave, fin);
    return { err: failMsg, noteId: noteId, fin: fin, next: nextSave, total: total, cnt: cnt, part: !!o.part, title: title, conv: tConv, secs: Math.round((Date.now() - t0) / 1000) };
  }

  function pickedFiles() {
    var f = Array.prototype.slice.call($(".po-file").files || []);
    if (f.length && /^image\//.test(f[0].type || "")) return f.filter(function (x) { return /^image\//.test(x.type || ""); }).sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    return f.slice(0, 1);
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
    var scope = $(".po-scope").value, meth = $(".po-meth").value, q1 = parseInt($(".po-p1").value, 10), q2 = parseInt($(".po-p2").value, 10);
    if (scope !== "all" && !(q1 >= 1)) { status("পৃষ্ঠার নম্বর দিন", true); return; }
    if (scope === "rng" && !(q2 >= q1)) { status("শেষ পৃষ্ঠা শুরুর পৃষ্ঠার সমান বা বড় হতে হবে", true); return; }
    if (scope === "one") q2 = q1;
    run = { stop: false };
    $(".po-bar i").style.width = "0%";
    $(".po-go").hidden = true; $(".po-stop").hidden = false; $(".po-open").hidden = true; $(".po-reset").hidden = true;
    var keep = plug("OfflineAudio");
    function awake(on, t) { try { keep && keep.prebuild({ on: on, text: t || "PDF থেকে নোট তৈরি হচ্ছে" }); } catch (e) {} }
    var wl = null; try { navigator.wakeLock && navigator.wakeLock.request("screen").then(function (l) { wl = l; }, function () {}); } catch (e) {}
    awake(true);
    function finish() { awake(false); try { wl && wl.release(); } catch (e) {} run = null; $(".po-go").hidden = false; $(".po-stop").hidden = true; $(".po-reset").hidden = false; }
    status("প্রস্তুত হচ্ছে…");
    var rawBuf = null;
    (isImg ? Promise.resolve({ name: cleanName(file.name.replace(/\.[a-z0-9]+$/i, "")) }) : getBytes({ url: url, file: file })).then(function (src) {
      status("লাইব্রেরি আনা হচ্ছে…");
      return Promise.all([isImg ? 0 : lib()]).then(function () {
        if (isImg) return imgDoc(files);
        pdf3.GlobalWorkerOptions.workerSrc = PDFW;
        try { rawBuf = src.buf.slice(0); } catch (e) { rawBuf = null; }
        return pdf3.getDocument({ data: src.buf }).promise;
      }).then(function (pdf) {
        return pdf.getMetadata().catch(function () { return null; }).then(function (md) {
          var title = sane(md && md.info && md.info.Title) || sane(src.name) || ("PDF " + new Date().toLocaleDateString());
          return window.DRNOTE.findOcr(title).then(function (old) {
            var part = scope !== "all";
            if (part) {
              if (q1 > pdf.numPages) throw new Error("এই বইয়ে মোট " + bn(pdf.numPages) + " পৃষ্ঠা; " + bn(q1) + " নম্বর পৃষ্ঠা নেই");
              q2 = Math.min(q2, pdf.numPages); title = title + " (পৃষ্ঠা " + bn(q1) + (q2 > q1 ? "–" + bn(q2) : "") + ")";
            }
            var j = { pdf: pdf, raw: rawBuf, from: part ? q1 : 1, to: part ? q2 : 0, part: part, meth: meth, text: title + "\n", title: title, noteId: "" };
            if (!part && old && old.ocr && old.ocr.total === pdf.numPages && old.ocr.next > 1 && old.ocr.next <= pdf.numPages && confirm("“" + title + "” আগে পৃষ্ঠা " + bn(old.ocr.next - 1) + " পর্যন্ত হয়েছিল। সেখান থেকে চালিয়ে যাবেন? (না চাপলে নতুন করে শুরু)")) {
              j.noteId = old.id; j.from = old.ocr.next;
              return window.DRNOTE.getText(old.id).then(function (t) { j.text = t || j.text; return j; });
            }
            return j;
          });
        });
      });
    }).then(function (j) { return ocrJob(j); }).then(function (r) {
      var m = Math.floor(r.secs / 60), sc = r.secs % 60;
      if (r.fin) { $(".po-bar i").style.width = "100%"; status("✅ শেষ — “" + r.title + "” নামে নোটে সেভ হয়েছে (" + bn(r.cnt) + " পৃষ্ঠা, " + bn(m) + " মি " + bn(sc) + " সে" + (r.conv ? "; ছবি তৈরি শেষ " + bn(r.conv) + " সে-তে" : "") + ")"); }
      else if (r.err) status("⚠ থেমে গেছে — " + r.err + "। পৃষ্ঠা " + bn(r.next - 1) + " পর্যন্ত হয়েছে; একটু পরে আবার শুরু করুন।", true);
      else status("থামানো হয়েছে — পৃষ্ঠা " + bn(r.next - 1) + " পর্যন্ত নোটে সেভ আছে। একই নাম ও লিংক দিয়ে আবার শুরু করলে বাকি থেকে চলবে।");
      $(".po-open").hidden = !r.noteId; $(".po-open").onclick = function () { location.hash = "#note/" + r.noteId; };
    }).catch(function (e) { status("⚠ " + (e && e.message || e), true); }).then(finish);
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
  function show() { build(); warm(); }
  function build() {
    if (box) return;
    box = document.getElementById("drPdfOcr"); if (!box) return;
    box.innerHTML = '<div class="po-card">' +
      '<div class="po-row"><input class="po-url" type="url" inputmode="url" placeholder="লিংক দিন" autocomplete="off"><input class="po-file" type="file" accept="application/pdf,.pdf,image/*" multiple hidden><button type="button" class="po-pick">📄 PDF বা ছবি বাছুন</button></div><div class="po-fn"></div>' +
      '<div class="po-opt"><label>কোন পৃষ্ঠা</label><select class="po-scope"><option value="all">পুরো বই</option><option value="one">একটি পৃষ্ঠা</option><option value="rng">পৃষ্ঠা থেকে পৃষ্ঠা</option></select>' +
      '<div class="po-pg" hidden><input class="po-p1" type="number" inputmode="numeric" min="1" placeholder="যে পৃষ্ঠা"><span class="po-to">থেকে</span><input class="po-p2" type="number" inputmode="numeric" min="1" placeholder="শেষ পৃষ্ঠা"></div>' +
      '<label>পদ্ধতি</label><select class="po-meth"><option value="jpg">PDF → JPG → টেক্সট</option><option value="pdf">PDF → টেক্সট (সরাসরি, ছবি ছাড়া)</option></select></div>' +
      '<div class="po-bar"><i></i></div><div class="po-st"></div>' +
      '<button type="button" class="po-go">▶ শুরু করুন</button><button type="button" class="po-stop" hidden>⏹ থামান ও এ পর্যন্ত সেভ করুন</button>' +
      '<button type="button" class="po-open" hidden>📝 নোটটি খুলুন</button><button type="button" class="po-reset">🔄 রিসেট (নতুন করে শুরু)</button>' +
      '</div>';
    $(".po-pick").onclick = function () { $(".po-file").click(); };
    $(".po-file").onchange = function () { var f = pickedFiles(); $(".po-fn").textContent = f.length > 1 ? bn(f.length) + "টি ছবি (নামের ক্রমে পৃষ্ঠা)" : (f[0] ? f[0].name : ""); };
    try { localStorage.removeItem("drPoGk"); localStorage.removeItem("drPoEng"); } catch (e) {}
    function scopeUi() { var v = $(".po-scope").value; $(".po-pg").hidden = v === "all"; $(".po-p2").hidden = $(".po-to").hidden = v !== "rng"; $(".po-p1").placeholder = v === "rng" ? "শুরুর পৃষ্ঠা" : "যে পৃষ্ঠা"; }
    $(".po-scope").onchange = scopeUi; scopeUi();
    /* রিসেট: লিংক, বাছাই-করা ফাইল, অগ্রগতি, ফল সব সাফ; চলার সময় নয় */
    $(".po-reset").onclick = function () {
      if (run) return;
      $(".po-url").value = ""; $(".po-file").value = ""; $(".po-fn").textContent = ""; $(".po-bar i").style.width = "0%";
      status(""); $(".po-open").hidden = true; $(".po-scope").value = "all"; $(".po-p1").value = $(".po-p2").value = ""; $(".po-meth").value = "jpg"; scopeUi();
    };
    $(".po-go").onclick = start;
    $(".po-stop").onclick = function () { if (run) { run.stop = true; status("থামানো হচ্ছে…"); } };
  }

  /* অ্যাপের নিজের পাতা (#pdfocr): app.js-এর route() এটা খোলে; নেভিগেশন ও ফোনের ব্যাক বাটন Daily Note-এর মতোই */
  window.DRPDFOCR = { show: show };
  if (/^#pdfocr/.test(location.hash || "")) { var h0 = document.getElementById("drPdfOcr"); if (h0 && !h0.hidden) show(); }
})();
