/* Daily Ruqyah — PDF থেকে নোট (OCR)। সাইডবার › "PDF থেকে নোট (OCR)"।
   লিংক (Google Drive বা যেকোনো ওয়েবসাইট) বা ফোনের PDF → পৃষ্ঠা ধরে ছবি → tesseract.js OCR → বইয়ের নামে নোট (Daily Note)।
   লাইব্রেরি প্রথমবার ব্যবহারে নেট থেকে আসে (pdf.js 3.11.174, tesseract.js 5.1.1)। লিংক নামানো অ্যাপে নেটিভ PdfFetch প্লাগিন দিয়ে (CORS বাধা এড়াতে)। */
(function () {
  "use strict";
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  var PDFW = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  var TESS = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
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
    var pdf = o.pdf, total = pdf.numPages, T = window.Tesseract, sched = null, text = o.text, title = o.title, noteId = o.noteId, langs = o.lang;
    var online = o.engine === "online" && plug("SiteOcr"), gem = o.engine === "gemini" ? o.gkey : "", fbW = null, onFail = 0, rendCnt = 0;
    var useLayer = $(".po-layer").checked, res = {}, nextSave = o.from, doneCnt = 0, lastSaved = o.from, t0 = Date.now();
    async function mk(list) {
      if (sched) await sched.terminate();
      sched = T.createScheduler();
      var n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
      for (var i = 0; i < n; i++) { status("OCR ইঞ্জিন তৈরি হচ্ছে (" + bn(i + 1) + "/" + bn(n) + ")… প্রথমবার ভাষার ফাইল নামবে"); sched.addWorker(await T.createWorker(list)); }
      return n;
    }
    function save(next, done) {
      return window.DRNOTE.put({ id: noteId || undefined, title: title, text: text, ocr: { total: total, next: next, lang: (langs === "auto" || online || gem) ? "ara+ben+eng" : langs, done: !!done } }).then(function (id) { noteId = id; });
    }
    function flush() { while (res[nextSave] !== undefined) { text += "\n\n— পৃষ্ঠা " + bn(nextSave) + " —\n" + res[nextSave]; delete res[nextSave]; nextSave++; } }
    var nW = 0, det = null, autoDone = langs !== "auto" || !!online || !!gem;
    if (online) nW = 99; else if (gem) nW = 4; else if (autoDone) nW = await mk(langs.split("+"));
    /* অনলাইন ব্যর্থ হলে ফোনের OCR (আরবি+বাংলা+ইংরেজি একসাথে) */
    function localFb(cv) {
      if (!fbW) fbW = (async function () { status("অনলাইন OCR ব্যর্থ — ফোনের OCR-এ ফিরছি…"); if (!T) { await loadScript(TESS); T = window.Tesseract; } return T.createWorker(["ara", "ben", "eng"]); })();
      return fbW.then(function (w) { return w.recognize(cv); }).then(function (r) { return String(r.data.text || "").trim(); });
    }
    var rq = 0, rw = [];
    function rl(fn) { /* ছবি বানানো একসাথে সর্বোচ্চ ৩টা (মেমরি বাঁচাতে); পাঠানো ১০০টা একসাথে (পরীক্ষা) */
      return new Promise(function (ok, no) {
        function go() { rq++; fn().then(ok, no).then(function () { rq--; if (rw.length) rw.shift()(); }); }
        if (rq < 3) go(); else rw.push(go);
      });
    }
    /* Gemini দৃষ্টি-OCR: আরবি হরকতসহ, বাংলা ও ইংরেজি মেশানো পৃষ্ঠাও ঠিক পড়ে। নিজের API কী; ৪২৯/সার্ভার-ব্যস্ততায় অপেক্ষা করে আবার চেষ্টা */
    var GM = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-flash-lite-latest"], gmI = 0, gmUntil = 0;
    var GP = "এই পৃষ্ঠার ছবির সব লেখা হুবহু লেখায় তোলো (OCR)। আরবি অংশ হরকতসহ আরবি হরফেই লেখো, বাংলা বাংলায়, ইংরেজি ইংরেজিতে। কোনো ব্যাখ্যা, অনুবাদ বা সংশোধন যোগ কোরো না, মার্কডাউন (** ইত্যাদি) ব্যবহার কোরো না; পৃষ্ঠার ক্রম ও লাইন যেমন আছে তেমন রাখো। পৃষ্ঠায় লেখা না থাকলে কিছুই লিখো না।";
    function fatal(m) { var e = new Error(m); e.fatal = true; return e; }
    async function gm(du, n) {
      var b64 = du.split(",")[1];
      for (var k = 0; k < 7 && !run.stop; k++) {
        var w = gmUntil - Date.now(); if (w > 0) await new Promise(function (z) { setTimeout(z, w); });
        try {
          var r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + GM[gmI] + ":generateContent", { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": gem },
            body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: "image/jpeg", data: b64 } }, { text: GP }] }], generationConfig: { temperature: 0, maxOutputTokens: 8192 } }) });
          if (r.status === 200) {
            var j = await r.json(), ps = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
            var t = ps.map(function (x) { return x.text || ""; }).join("").replace(/^```[a-z]*\n?|\n?```$/g, "").replace(/\*\*/g, "").trim();
            if (t) return t;
            break; /* ফাঁকা (যেমন নিরাপত্তা-ফিল্টার) — নিচে অন্য ইঞ্জিনে */
          }
          if (r.status === 404 && gmI < GM.length - 1) { gmI++; continue; }
          if (r.status === 400 || r.status === 401 || r.status === 403) throw fatal("Gemini কী কাজ করছে না (ভুল কী, বা এই কীতে Gemini চালু নেই)। কী ঠিক আছে কি না দেখুন।");
          gmUntil = Date.now() + Math.min(60000, 4000 * Math.pow(2, k)); /* ৪২৯ বা সার্ভার-ব্যস্ত: সবাই একসাথে থামে */
          if (r.status === 429) status("Gemini-র ফ্রি সীমা ছুঁয়েছে — একটু থেমে আবার চলবে…");
        } catch (e) { if (e && e.fatal) throw e; gmUntil = Date.now() + 3000 * (k + 1); }
      }
      return plug("SiteOcr") ? onl(du, n) : localFb(du);
    }
    async function onl(du, n) {
      var b64 = du.split(",")[1];
      if (onFail < 6) for (var k = 0; k < 3; k++) {
        try { var r = await plug("SiteOcr").ocr({ b64: b64, name: "page-" + n + ".jpg" }); var t = String(r && r.text || "").trim(); if (t) { onFail = 0; return t; } }
        catch (e) { }
        await new Promise(function (z) { setTimeout(z, 2000 * (k + 1)); });
      }
      onFail++; return localFb(du);
    }
    async function one(n) {
      try {
        var pg = await pdf.getPage(n), t = useLayer ? await textLayer(pg) : "";
        if (!t) {
          if (gem) { var gu = await rl(async function () { var c1 = await renderCanvas(pg); var u1 = c1.toDataURL("image/jpeg", 0.85); c1.width = c1.height = 0; return u1; }); t = await gm(gu, n); pg.cleanup(); return t; }
          if (online) { var du = await rl(async function () { var c0 = await renderCanvas(pg); var u = c0.toDataURL("image/jpeg", 0.85); c0.width = c0.height = 0; return u; }); rendCnt++; barUp(); t = await onl(du, n); pg.cleanup(); return t; }
          var cv = await renderCanvas(pg);
          if (!sched && !det) { /* স্বয়ংক্রিয় ভাষা: প্রথম OCR-পৃষ্ঠা তিন ভাষায় পড়ে ভাষা ঠিক করা */
            det = (async function () {
              status("ভাষা চেনা হচ্ছে…");
              var RX = { ara: /[\u0600-\u06FF]/g, ben: /[\u0980-\u09FF]/g, eng: /[A-Za-z]/g }, sc = {}, best = "", bt = "", tot = 0;
              for (var L in RX) {
                var w0 = await T.createWorker([L]), r0 = await w0.recognize(cv); await w0.terminate();
                var tx = String(r0.data.text || ""); sc[L] = ((tx.match(RX[L]) || []).length) * Math.pow(Math.max(r0.data.confidence || 0, 1) / 100, 3); tot += sc[L];
                if (!best || sc[L] > sc[best]) { best = L; bt = tx.trim(); }
              }
              var pick = Object.keys(sc).filter(function (k) { return sc[best] > 0 && sc[k] >= sc[best] * 0.8; });
              langs = (pick.length ? pick : [best]).join("+"); status("ভাষা: " + langs + " — OCR ইঞ্জিন তৈরি হচ্ছে…");
              nW = await mk(langs.split("+")); { var r1 = await sched.addJob("recognize", cv); return String(r1.data.text || bt).trim(); }
            })();
            t = await det;
          } else { if (det) await det; var r = await sched.addJob("recognize", cv); t = String(r.data.text || "").trim(); }
          cv.width = cv.height = 0;
        }
        pg.cleanup(); return t;
      } catch (e) { if (e && e.fatal) throw e; return "[OCR হয়নি: " + (e && e.message || e) + "]"; }
    }
    /* প্রথম OCR-পৃষ্ঠা আগে একা চলে (স্বয়ংক্রিয় ভাষার জন্য), বাকি একসাথে কয়েকটা */
    var inflight = new Set(), n = o.from;
    function barUp() { /* অগ্রগতি = শেষ হওয়া পৃষ্ঠার সংখ্যা (ক্রম নির্বিশেষে); অনলাইনে ছবি বানানোও কিছুটা ধরা হয় */
      var all = Math.max(1, total - o.from + 1), pc = online ? (rendCnt * 0.2 + doneCnt * 0.8) / all : doneCnt / all;
      $(".po-bar i").style.width = Math.min(99, Math.round(pc * 100)) + "%";
    }
    function launch(n) {
      var p = one(n).then(function (t) {
        res[n] = t; doneCnt++; flush();
        var el = (Date.now() - t0) / 1000, left = Math.round(el / doneCnt * (total - o.from + 1 - doneCnt));
        barUp();
        status("পৃষ্ঠা " + bn(doneCnt + o.from - 1) + " / " + bn(total) + " সম্পন্ন · বাকি আনুমানিক " + bn(Math.floor(left / 60)) + " মি " + bn(left % 60) + " সে");
        inflight.delete(p);
        if (nextSave - lastSaved >= 3) { lastSaved = nextSave; return save(nextSave); }
      });
      inflight.add(p); return p;
    }
    if (!autoDone && n <= total) { await launch(n); n++; }
    while (n <= total && !run.stop) {
      while (inflight.size >= Math.max(2, nW + 1)) await Promise.race(Array.from(inflight));
      launch(n); n++;
    }
    await Promise.all(Array.from(inflight)); flush();
    try { sched && await sched.terminate(); } catch (e) {}
    try { fbW && await (await fbW).terminate(); } catch (e) {}
    var fin = nextSave > total;
    await save(nextSave, fin);
    return { noteId: noteId, fin: fin, next: nextSave, total: total, title: title, secs: Math.round((Date.now() - t0) / 1000) };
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
    var url = $(".po-url").value.trim(), files = pickedFiles(), file = files[0] || null, lang = "auto", engine = $(".po-eng").value, gkey = ($(".po-gk").value || "").trim(), isImg = !!(file && /^image\//.test(file.type || ""));
    if (engine === "online" && !plug("SiteOcr")) { engine = "local"; status("অনলাইন OCR শুধু অ্যাপে (APK) চলে; এখন ফোনের OCR দিয়ে চলছে…"); }
    if (!url && !file) { status("লিংক দিন অথবা PDF/ছবি বাছুন", true); return; }
    if (engine === "gemini") { if (!gkey) { status("Gemini API কী বসান (aistudio.google.com থেকে বিনামূল্যে পাওয়া যায়)", true); return; } try { localStorage.setItem("drPoGk", gkey); } catch (e) {} }
    run = { stop: false };
    $(".po-bar i").style.width = "0%";
    $(".po-go").hidden = true; $(".po-stop").hidden = false; $(".po-open").hidden = true;
    var keep = plug("OfflineAudio");
    function awake(on, t) { try { keep && keep.prebuild({ on: on, text: t || "PDF থেকে নোট তৈরি হচ্ছে" }); } catch (e) {} }
    var wl = null; try { navigator.wakeLock && navigator.wakeLock.request("screen").then(function (l) { wl = l; }, function () {}); } catch (e) {}
    awake(true);
    function finish() { awake(false); try { wl && wl.release(); } catch (e) {} run = null; $(".po-go").hidden = false; $(".po-stop").hidden = true; }
    status("প্রস্তুত হচ্ছে…");
    (isImg ? Promise.resolve({ name: cleanName(file.name.replace(/\.[a-z0-9]+$/i, "")) }) : getBytes({ url: url, file: file })).then(function (src) {
      status("লাইব্রেরি আনা হচ্ছে…");
      return Promise.all([window.pdfjsLib || isImg ? 0 : loadScript(PDFJS), window.Tesseract ? 0 : loadScript(TESS)]).then(function () {
        if (isImg) return imgDoc(files);
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
        return window.pdfjsLib.getDocument({ data: src.buf }).promise;
      }).then(function (pdf) {
        return pdf.getMetadata().catch(function () { return null; }).then(function (md) {
          var title = $(".po-title").value.trim() || sane(md && md.info && md.info.Title) || sane(src.name) || ("PDF " + new Date().toLocaleDateString());
          $(".po-title").value = title;
          return window.DRNOTE.findOcr(title).then(function (old) {
            var j = { pdf: pdf, from: 1, text: title + "\n", lang: lang, title: title, noteId: "", engine: engine, gkey: gkey };
            if (old && old.ocr && old.ocr.total === pdf.numPages && old.ocr.next > 1 && old.ocr.next <= pdf.numPages && confirm("“" + title + "” আগে পৃষ্ঠা " + bn(old.ocr.next - 1) + " পর্যন্ত হয়েছিল। সেখান থেকে চালিয়ে যাবেন? (না চাপলে নতুন করে শুরু)")) {
              j.noteId = old.id; j.from = old.ocr.next; j.lang = old.ocr.lang || lang;
              return window.DRNOTE.getText(old.id).then(function (t) { j.text = t || j.text; return j; });
            }
            return j;
          });
        });
      });
    }).then(function (j) { return ocrJob(j); }).then(function (r) {
      var m = Math.floor(r.secs / 60), sc = r.secs % 60;
      if (r.fin) { $(".po-bar i").style.width = "100%"; status("✅ শেষ — “" + r.title + "” নামে নোটে সেভ হয়েছে (" + bn(r.total) + " পৃষ্ঠা, " + bn(m) + " মি " + bn(sc) + " সে)"); }
      else status("থামানো হয়েছে — পৃষ্ঠা " + bn(r.next - 1) + " পর্যন্ত নোটে সেভ আছে। একই নাম ও লিংক দিয়ে আবার শুরু করলে বাকি থেকে চলবে।");
      $(".po-open").hidden = false; $(".po-open").onclick = function () { location.hash = "#note/" + r.noteId; };
    }).catch(function (e) { status("⚠ " + (e && e.message || e), true); }).then(finish);
  }

  function show() { build(); }
  function build() {
    if (box) return;
    box = document.getElementById("drPdfOcr"); if (!box) return;
    box.innerHTML = '<div class="po-card">' +
      '<div class="po-row"><input class="po-url" type="url" inputmode="url" placeholder="লিংক দিন (Google Drive বা অন্য সাইট)" autocomplete="off"><input class="po-file" type="file" accept="application/pdf,.pdf,image/*" multiple hidden><button type="button" class="po-pick">📄 PDF বা ছবি বাছুন</button></div><div class="po-fn"></div>' +
      '<div class="po-bar"><i></i></div><div class="po-st"></div>' +
      '<label>OCR ইঞ্জিন</label><select class="po-eng"><option value="local">ফোনে (Tesseract) — কিছু বাইরে যায় না</option><option value="online">অনলাইন (imagetotext.my) — আরবি+বাংলা মেশানো ভালো পড়ে</option><option value="gemini">Gemini — আরবি হরকতসহ সবচেয়ে নিখুঁত (নিজের API কী লাগে)</option></select><input class="po-gk" type="password" placeholder="Gemini API কী (aistudio.google.com — ফ্রি)" autocomplete="off" autocapitalize="off" spellcheck="false" hidden>' +
      '<label class="po-ck"><input type="checkbox" class="po-layer" checked> PDF-এ নিজস্ব লেখা থাকলে সেটাই নাও (সবচেয়ে দ্রুত ও নির্ভুল)</label>' +
      '<label>নোটের নাম (খালি রাখলে বইয়ের নাম নিজে থেকে বসবে)</label><input class="po-title" type="text" placeholder="স্বয়ংক্রিয়">' +
      '<button type="button" class="po-go">▶ শুরু করুন</button><button type="button" class="po-stop" hidden>⏹ থামান ও এ পর্যন্ত সেভ করুন</button>' +
      '<button type="button" class="po-open" hidden>📝 নোটটি খুলুন</button>' +
      '</div>';
    $(".po-pick").onclick = function () { $(".po-file").click(); };
    $(".po-file").onchange = function () { var f = pickedFiles(); $(".po-fn").textContent = f.length > 1 ? bn(f.length) + "টি ছবি (নামের ক্রমে পৃষ্ঠা)" : (f[0] ? f[0].name : ""); if (f[0] && !$(".po-title").value) $(".po-title").value = sane(f[0].name.replace(/\.[a-z0-9]+$/i, "")); };
    try { $(".po-eng").value = localStorage.getItem("drPoEng") || "local"; } catch (e) {}
    function gkShow() { $(".po-gk").hidden = $(".po-eng").value !== "gemini"; }
    try { $(".po-gk").value = localStorage.getItem("drPoGk") || ""; } catch (e) {}
    $(".po-eng").onchange = function () { try { localStorage.setItem("drPoEng", this.value); } catch (e) {} gkShow(); };
    gkShow();
    $(".po-go").onclick = start;
    $(".po-stop").onclick = function () { if (run) { run.stop = true; status("থামানো হচ্ছে…"); } };
  }

  /* অ্যাপের নিজের পাতা (#pdfocr): app.js-এর route() এটা খোলে; নেভিগেশন ও ফোনের ব্যাক বাটন Daily Note-এর মতোই */
  window.DRPDFOCR = { show: show };
  if (/^#pdfocr/.test(location.hash || "")) { var h0 = document.getElementById("drPdfOcr"); if (h0 && !h0.hidden) show(); }
})();
