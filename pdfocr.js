/* Daily Ruqyah — PDF থেকে নোট (OCR)। সাইডবার › "PDF থেকে নোট (OCR)"।
   লিংক (Google Drive বা যেকোনো ওয়েবসাইট) বা ফোনের PDF → পৃষ্ঠা ধরে ছবি → tesseract.js OCR → বইয়ের নামে নোট (Daily Note)।
   লাইব্রেরি প্রথমবার ব্যবহারে নেট থেকে আসে (pdf.js 3.11.174, tesseract.js 5.1.1)। লিংক নামানো অ্যাপে নেটিভ PdfFetch প্লাগিন দিয়ে (CORS বাধা এড়াতে)। */
(function () {
  "use strict";
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  var PDFW = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  var TESS = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  var LANGS = [["ara", "আরবি"], ["ben", "বাংলা"], ["eng", "ইংরেজি"], ["ara+eng", "আরবি + ইংরেজি"], ["ben+eng", "বাংলা + ইংরেজি"], ["ara+ben", "আরবি + বাংলা"]];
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
  function start() {
    if (run) return;
    var url = $(".po-url").value.trim(), file = $(".po-file").files[0] || null, lang = $(".po-lang").value;
    if (!url && !file) { status("লিংক দিন অথবা ফোন থেকে PDF বাছুন", true); return; }
    run = { stop: false };
    $(".po-go").hidden = true; $(".po-stop").hidden = false; $(".po-open").hidden = true;
    var keep = plug("OfflineAudio");
    function awake(on, t) { try { keep && keep.prebuild({ on: on, text: t || "PDF থেকে নোট তৈরি হচ্ছে" }); } catch (e) {} }
    var wl = null; try { navigator.wakeLock && navigator.wakeLock.request("screen").then(function (l) { wl = l; }, function () {}); } catch (e) {}
    awake(true);
    var worker = null, noteId = "", title = "";
    function finish() {
      awake(false); try { wl && wl.release(); } catch (e) {}
      try { worker && worker.terminate(); } catch (e) {}
      run = null; $(".po-go").hidden = false; $(".po-stop").hidden = true;
    }
    status("প্রস্তুত হচ্ছে…");
    getBytes({ url: url, file: file }).then(function (src) {
      status("লাইব্রেরি আনা হচ্ছে…");
      return Promise.all([window.pdfjsLib ? 0 : loadScript(PDFJS), window.Tesseract ? 0 : loadScript(TESS)]).then(function () {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
        return window.pdfjsLib.getDocument({ data: src.buf }).promise;
      }).then(function (pdf) {
        return pdf.getMetadata().catch(function () { return null; }).then(function (md) {
          title = $(".po-title").value.trim() || sane(md && md.info && md.info.Title) || sane(src.name) || ("PDF " + new Date().toLocaleDateString());
          $(".po-title").value = title;
          return window.DRNOTE.findOcr(title).then(function (old) {
            var from = 1, head = title + "\n", text = head;
            if (old && old.ocr && old.ocr.total === pdf.numPages && old.ocr.next > 1 && old.ocr.next <= pdf.numPages && confirm("“" + title + "” আগে পৃষ্ঠা " + bn(old.ocr.next - 1) + " পর্যন্ত হয়েছিল। সেখান থেকে চালিয়ে যাবেন? (না চাপলে নতুন করে শুরু)")) {
              noteId = old.id; from = old.ocr.next; lang = old.ocr.lang || lang;
              return window.DRNOTE.getText(noteId).then(function (t) { return { pdf: pdf, from: from, text: t || head }; });
            }
            return { pdf: pdf, from: 1, text: text };
          });
        });
      });
    }).then(function (j) {
      var pdf = j.pdf, text = j.text, total = pdf.numPages;
      status("OCR ইঞ্জিন তৈরি হচ্ছে (প্রথমবার ভাষার ফাইল নামবে)…");
      return window.Tesseract.createWorker(lang.split("+")).then(function (w) {
        worker = w;
        function save(next, done) {
          return window.DRNOTE.put({ id: noteId || undefined, title: title, text: text, ocr: { total: total, next: next, lang: lang, done: !!done } }).then(function (id) { noteId = id; });
        }
        function page(n) {
          if (n > total || run.stop) return save(n, n > total).then(function () { return n; });
          $(".po-bar i").style.width = Math.round((n - 1) / total * 100) + "%";
          status("পৃষ্ঠা " + bn(n) + " / " + bn(total) + " — OCR চলছে…");
          return pdf.getPage(n).then(function (pg) {
            var v1 = pg.getViewport({ scale: 1 }), sc = Math.max(1, Math.min(3, 1800 / v1.width)), v = pg.getViewport({ scale: sc });
            var cv = document.createElement("canvas"); cv.width = Math.round(v.width); cv.height = Math.round(v.height);
            var ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
            return pg.render({ canvasContext: ctx, viewport: v }).promise.then(function () { return worker.recognize(cv); }).then(function (r) {
              cv.width = cv.height = 0; pg.cleanup();
              text += "\n\n— পৃষ্ঠা " + bn(n) + " —\n" + String(r.data.text || "").trim();
            });
          }).catch(function (e) {
            text += "\n\n— পৃষ্ঠা " + bn(n) + " —\n[OCR হয়নি: " + (e && e.message || e) + "]";
          }).then(function () { return (n % 3 === 0 ? save(n + 1) : Promise.resolve()); }).then(function () { return page(n + 1); });
        }
        return page(j.from).then(function (n) {
          if (n > total) { $(".po-bar i").style.width = "100%"; status("✅ শেষ — “" + title + "” নামে নোটে সেভ হয়েছে (" + bn(total) + " পৃষ্ঠা)"); }
          else status("থামানো হয়েছে — পৃষ্ঠা " + bn(n - 1) + " পর্যন্ত নোটে সেভ আছে। একই নাম ও লিংক দিয়ে আবার শুরু করলে বাকি থেকে চলবে।");
          $(".po-open").hidden = false; $(".po-open").onclick = function () { close(); location.hash = "#note/" + noteId; };
        });
      });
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
      '<label>নোটের নাম (খালি রাখলে বইয়ের নাম নিজে থেকে বসবে)</label><input class="po-title" type="text" placeholder="স্বয়ংক্রিয়">' +
      '<button type="button" class="po-go">▶ শুরু করুন</button><button type="button" class="po-stop" hidden>⏹ থামান ও এ পর্যন্ত সেভ করুন</button>' +
      '<div class="po-bar"><i></i></div><div class="po-st"></div><button type="button" class="po-open" hidden>📝 নোটটি খুলুন</button>' +
      '<p class="po-hint">প্রতিটি পৃষ্ঠা ছবি করে OCR হয় এবং নোটে বইয়ের নামের নিচে “— পৃষ্ঠা ন —” চিহ্নসহ জমা হয়। বড় বইয়ে সময় লাগে; কাজ চলার সময় অ্যাপ খোলা রাখুন। ফোনে সব হয়, কোনো সার্ভারে লেখা যায় না (শুধু লাইব্রেরি ও ভাষার ফাইল নামে)।</p>' +
      '</div></div>';
    document.body.appendChild(box);
    $(".po-back").onclick = close;
    $(".po-pick").onclick = function () { $(".po-file").click(); };
    $(".po-file").onchange = function () { var f = this.files[0]; $(".po-fn").textContent = f ? f.name : ""; if (f && !$(".po-title").value) $(".po-title").value = sane(f.name); };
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
