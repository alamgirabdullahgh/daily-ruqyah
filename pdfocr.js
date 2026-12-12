/* Daily Ruqyah — PDF থেকে নোট (OCR)। সাইডবার › "PDF থেকে নোট (OCR)"।
   লিংক (Google Drive বা যেকোনো ওয়েবসাইট) বা ফোনের PDF → পৃষ্ঠা ধরে ছবি → tesseract.js OCR → বইয়ের নামে নোট (Daily Note)।
   লাইব্রেরি প্রথমবার ব্যবহারে নেট থেকে আসে (pdf.js 3.11.174, tesseract.js 5.1.1)। লিংক নামানো অ্যাপে নেটিভ PdfFetch প্লাগিন দিয়ে (CORS বাধা এড়াতে)। */
(function () {
  "use strict";
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  var PDFW = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  var TESS = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  var LANGS = [["auto", "স্বয়ংক্রিয় (নিজে চিনবে)"], ["ara", "আরবি"], ["ben", "বাংলা"], ["eng", "ইংরেজি"], ["ara+eng", "আরবি + ইংরেজি"], ["ben+eng", "বাংলা + ইংরেজি"], ["ara+ben", "আরবি + বাংলা"]];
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
    var online = o.engine === "online" && plug("SiteOcr"), fbW = null, onFail = 0;
    var useLayer = $(".po-layer").checked, res = {}, nextSave = o.from, doneCnt = 0, lastSaved = o.from, t0 = Date.now();
    async function mk(list) {
      if (sched) await sched.terminate();
      sched = T.createScheduler();
      var n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
      for (var i = 0; i < n; i++) { status("OCR ইঞ্জিন তৈরি হচ্ছে (" + bn(i + 1) + "/" + bn(n) + ")… প্রথমবার ভাষার ফাইল নামবে"); sched.addWorker(await T.createWorker(list)); }
      return n;
    }
    function save(next, done) {
      return window.DRNOTE.put({ id: noteId || undefined, title: title, text: text, ocr: { total: total, next: next, lang: (langs === "auto" || online) ? "ara+ben+eng" : langs, done: !!done } }).then(function (id) { noteId = id; });
    }
    function flush() { while (res[nextSave] !== undefined) { text += "\n\n— পৃষ্ঠা " + bn(nextSave) + " —\n" + res[nextSave]; delete res[nextSave]; nextSave++; } }
    var nW = 0, det = null, autoDone = langs !== "auto" || !!online;
    if (online) nW = 9; else if (autoDone) nW = await mk(langs.split("+"));
    /* অনলাইন ব্যর্থ হলে ফোনের OCR (আরবি+বাংলা+ইংরেজি একসাথে) */
    function localFb(cv) {
      if (!fbW) fbW = (async function () { status("অনলাইন OCR ব্যর্থ — ফোনের OCR-এ ফিরছি…"); if (!T) { await loadScript(TESS); T = window.Tesseract; } return T.createWorker(["ara", "ben", "eng"]); })();
      return fbW.then(function (w) { return w.recognize(cv); }).then(function (r) { return String(r.data.text || "").trim(); });
    }
    var rq = 0, rw = [];
    function rl(fn) { /* ছবি বানানো একসাথে সর্বোচ্চ ৩টা (মেমরি বাঁচাতে); পাঠানো ১০টা একসাথে (সাইটের নিজের সীমা) */
      return new Promise(function (ok, no) {
        function go() { rq++; fn().then(ok, no).then(function () { rq--; if (rw.length) rw.shift()(); }); }
        if (rq < 3) go(); else rw.push(go);
      });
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
          if (online) { var du = await rl(async function () { var c0 = await renderCanvas(pg); var u = c0.toDataURL("image/jpeg", 0.85); c0.width = c0.height = 0; return u; }); t = await onl(du, n); pg.cleanup(); return t; }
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
      } catch (e) { return "[OCR হয়নি: " + (e && e.message || e) + "]"; }
    }
    /* প্রথম OCR-পৃষ্ঠা আগে একা চলে (স্বয়ংক্রিয় ভাষার জন্য), বাকি একসাথে কয়েকটা */
    var inflight = new Set(), n = o.from;
    function launch(n) {
      var p = one(n).then(function (t) {
        res[n] = t; doneCnt++; flush();
        var el = (Date.now() - t0) / 1000, left = Math.round(el / doneCnt * (total - o.from + 1 - doneCnt));
        $(".po-bar i").style.width = Math.round((nextSave - 1) / total * 100) + "%";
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

  function start() {
    if (run) return;
    var url = $(".po-url").value.trim(), file = $(".po-file").files[0] || null, lang = $(".po-lang").value, engine = $(".po-eng").value;
    if (engine === "online" && !plug("SiteOcr")) { engine = "local"; status("অনলাইন OCR শুধু অ্যাপে (APK) চলে; এখন ফোনের OCR দিয়ে চলছে…"); }
    if (!url && !file) { status("লিংক দিন অথবা ফোন থেকে PDF বাছুন", true); return; }
    run = { stop: false };
    $(".po-go").hidden = true; $(".po-stop").hidden = false; $(".po-open").hidden = true;
    var keep = plug("OfflineAudio");
    function awake(on, t) { try { keep && keep.prebuild({ on: on, text: t || "PDF থেকে নোট তৈরি হচ্ছে" }); } catch (e) {} }
    var wl = null; try { navigator.wakeLock && navigator.wakeLock.request("screen").then(function (l) { wl = l; }, function () {}); } catch (e) {}
    awake(true);
    function finish() { awake(false); try { wl && wl.release(); } catch (e) {} run = null; $(".po-go").hidden = false; $(".po-stop").hidden = true; }
    status("প্রস্তুত হচ্ছে…");
    getBytes({ url: url, file: file }).then(function (src) {
      status("লাইব্রেরি আনা হচ্ছে…");
      return Promise.all([window.pdfjsLib ? 0 : loadScript(PDFJS), window.Tesseract ? 0 : loadScript(TESS)]).then(function () {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
        return window.pdfjsLib.getDocument({ data: src.buf }).promise;
      }).then(function (pdf) {
        return pdf.getMetadata().catch(function () { return null; }).then(function (md) {
          var title = $(".po-title").value.trim() || sane(md && md.info && md.info.Title) || sane(src.name) || ("PDF " + new Date().toLocaleDateString());
          $(".po-title").value = title;
          return window.DRNOTE.findOcr(title).then(function (old) {
            var j = { pdf: pdf, from: 1, text: title + "\n", lang: lang, title: title, noteId: "", engine: engine };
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
      $(".po-open").hidden = false; $(".po-open").onclick = function () { close(); location.hash = "#note/" + r.noteId; };
    }).catch(function (e) { status("⚠ " + (e && e.message || e), true); }).then(finish);
  }

  function close() { if (run) run.stop = true; box.hidden = true; document.documentElement.classList.remove("po-on"); }
  function open() {
    build();
    var cl = document.getElementById("drClose"); try { cl && cl.click(); } catch (e) {}
    box.hidden = false; document.documentElement.classList.add("po-on");
  }
  function build() {
    if (box) return;
    box = document.createElement("div"); box.className = "po-root"; box.hidden = true;
    box.innerHTML = '<div class="po-top"><button type="button" class="po-back" aria-label="বন্ধ">←</button><b>PDF থেকে নোট (OCR)</b></div>' +
      '<div class="po-body"><div class="po-card">' +
      '<label>PDF-এর লিংক (Google Drive বা যেকোনো ওয়েবসাইট)</label><input class="po-url" type="url" inputmode="url" placeholder="https://drive.google.com/file/d/…" autocomplete="off">' +
      '<div class="po-or">অথবা</div><input class="po-file" type="file" accept="application/pdf,.pdf" hidden><button type="button" class="po-pick">📄 ফোন থেকে PDF বাছুন</button><div class="po-fn"></div>' +
      '<label>লেখার ভাষা</label><select class="po-lang">' + LANGS.map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join("") + '</select>' +
      '<label>OCR ইঞ্জিন</label><select class="po-eng"><option value="local">ফোনে (Tesseract) — কিছু বাইরে যায় না</option><option value="online">অনলাইন (imagetotext.my) — আরবি+বাংলা মেশানো ভালো পড়ে</option></select>' +
      '<p class="po-hint po-warn" hidden>⚠ অনলাইন ইঞ্জিনে প্রতিটি পৃষ্ঠার ছবি ওই সাইটের সার্ভারে যায়। ওটা ওদের ভেতরের ব্যবস্থা, যেকোনো সময় বন্ধ বা বদলে যেতে পারে; তখন অ্যাপ নিজে থেকে ফোনের OCR-এ ফিরবে। ভাষা বাছাই লাগে না।</p>' +
      '<label class="po-ck"><input type="checkbox" class="po-layer" checked> PDF-এ নিজস্ব লেখা থাকলে সেটাই নাও (সবচেয়ে দ্রুত ও নির্ভুল)</label>' +
      '<label>নোটের নাম (খালি রাখলে বইয়ের নাম নিজে থেকে বসবে)</label><input class="po-title" type="text" placeholder="স্বয়ংক্রিয়">' +
      '<button type="button" class="po-go">▶ শুরু করুন</button><button type="button" class="po-stop" hidden>⏹ থামান ও এ পর্যন্ত সেভ করুন</button>' +
      '<div class="po-bar"><i></i></div><div class="po-st"></div><button type="button" class="po-open" hidden>📝 নোটটি খুলুন</button>' +
      '<p class="po-hint">প্রতিটি পৃষ্ঠা ছবি করে OCR হয় এবং নোটে বইয়ের নামের নিচে “— পৃষ্ঠা ন —” চিহ্নসহ জমা হয়। বড় বইয়ে সময় লাগে; কাজ চলার সময় অ্যাপ খোলা রাখুন। “ফোনে” ইঞ্জিনে সব ফোনেই হয়, কোনো সার্ভারে লেখা যায় না (শুধু লাইব্রেরি ও ভাষার ফাইল নামে)।</p>' +
      '</div></div>';
    document.body.appendChild(box);
    $(".po-back").onclick = close;
    $(".po-pick").onclick = function () { $(".po-file").click(); };
    $(".po-file").onchange = function () { var f = this.files[0]; $(".po-fn").textContent = f ? f.name : ""; if (f && !$(".po-title").value) $(".po-title").value = sane(f.name); };
    try { $(".po-eng").value = localStorage.getItem("drPoEng") || "local"; } catch (e) {}
    $(".po-eng").onchange = function () { var on = this.value === "online"; $(".po-warn").hidden = !on; $(".po-lang").disabled = on; try { localStorage.setItem("drPoEng", this.value); } catch (e) {} };
    $(".po-eng").onchange();
    $(".po-go").onclick = start;
    $(".po-stop").onclick = function () { if (run) { run.stop = true; status("থামানো হচ্ছে…"); } };
  }

  function mount() {
    var nav = document.querySelector('.dr-nav[data-nav="note"]');
    if (!nav || document.getElementById("drPdfOcrBtn")) return;
    var b = document.createElement("button");
    b.type = "button"; b.id = "drPdfOcrBtn"; b.className = "dr-nav";
    b.innerHTML = '<i>🔍</i><span class="nv"><b>PDF থেকে নোট (OCR)</b><small>লিংক বা ফোনের PDF পড়ে নোটে সেভ</small></span><u aria-hidden="true">›</u>';
    b.onclick = open;
    nav.parentNode.insertBefore(b, nav.nextSibling);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
