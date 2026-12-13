/* Daily Ruqyah — টেক্সট টু স্পিচ। সাইডবার › "টেক্সট টু স্পিচ" (শুধু মালিকের লগইনে দেখা যায়)।
   লেখা → GitHub Actions (Daily-Automation রিপো, OmniVoice কণ্ঠ-নকল) → mp3 → এখানে শুনুন ও ডাউনলোড করুন।
   টোকেন: অ্যাপে মালিকের আগে থেকে মালিকের লগইনের চাবি দিয়ে এনক্রিপ্ট-করা টোকেন (ttstok.enc.js) খোলে; লগইন ছাড়া কিছু চলে না, আলাদা টোকেন লাগে না। অ্যাপের কোডে কোনো গোপন কিছু নেই। */
(function () {
  "use strict";
  var REPO = "alamgirabdullahgh/Daily-Automation", WF = "tts-kaggle.yml", BR = "main";
  var box = null, built = false, tok = "", hist = [], urlOld = null, polling = {};
  function $(s) { return box.querySelector(s); }
  function jget(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function b64d(x) { var r = atob(x), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  /* লগইনের চাবি (drBk) দিয়ে ttstok.enc.js খুলে টোকেন বের করে; লগইন না থাকলে ফাঁকা */
  function loginTok() {
    var E = window.__drTtsTokEnc, k = null; try { k = localStorage.getItem("drBk"); } catch (e) {}
    if (!E || !k || !window.crypto || !crypto.subtle) return Promise.resolve("");
    return crypto.subtle.importKey("raw", b64d(k), "AES-GCM", false, ["decrypt"]).then(function (K) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(E.n) }, K, b64d(E.c));
    }).then(function (pt) { return new TextDecoder().decode(pt); }, function () { return ""; });
  }
  function ownTok() { try { return localStorage.getItem("drGhTok") || ""; } catch (e) { return ""; } }
  function getTok() { return loginTok().then(function (t) { return t || ownTok(); }); }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var CSS = ".tts{padding:6px 2px 24px}.tts .tc{background:var(--card,#fff);border:1px solid var(--border,#e3e6ea);border-radius:16px;padding:14px;margin:0 0 12px}" +
    ".tts h2{margin:0 0 10px;font-size:19px;color:var(--primary,#1a4731)}.tts label{display:block;font-size:13px;opacity:.75;margin:10px 0 5px}" +
    ".tts textarea,.tts select,.tts input[type=password]{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:11px;border:1px solid var(--border,#ccd3cf);border-radius:12px;background:var(--bg,#fff);color:inherit}" +
    ".tts textarea{min-height:170px;line-height:1.6;resize:vertical}.tts input[type=range]{width:100%}.tts .tr{display:flex;gap:10px}.tts .tr>div{flex:1}" +
    ".tts .tb{display:block;width:100%;box-sizing:border-box;margin-top:12px;padding:13px;border:0;border-radius:12px;background:var(--primary,#1a4731);color:#fff;font:inherit;font-size:17px;font-weight:700;text-align:center;text-decoration:none;cursor:pointer}" +
    ".tts .tb:disabled{opacity:.5}.tts .tm{font-size:13px;opacity:.7;margin-top:6px}.tts .te{color:#b42318}" +
    ".tts .tbar{height:7px;background:rgba(128,128,128,.25);border-radius:5px;overflow:hidden;margin:9px 0}.tts .tbar i{display:block;width:30%;height:100%;background:var(--accent,#c9a84c);animation:ttsm 1.6s infinite ease-in-out}" +
    "@keyframes ttsm{0%{margin-left:-30%}100%{margin-left:100%}}.tts audio{width:100%;margin-top:8px}" +
    ".tts .th{display:flex;gap:8px;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(128,128,128,.2)}.tts .th:last-child{border:0}" +
    ".tts .th button{font:inherit;padding:7px 11px;border-radius:9px;border:1px solid rgba(128,128,128,.4);background:none;color:inherit;cursor:pointer}.tts details summary{cursor:pointer;font-weight:700;padding:4px 0}";

  function build() {
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    box.innerHTML = '<div class="tts">' +
      '<div class="tc"><h2>🔊 টেক্সট টু স্পিচ</h2>' +
      '<label>যে লেখা পড়াতে চান</label><textarea class="t-txt" placeholder="এখানে বাংলা লেখা বসান। প্রতিটি বাক্য আলাদা করে বানিয়ে জোড়া হবে।"></textarea><div class="tm t-cnt"></div>' +
      '<label>কণ্ঠ</label><select class="t-voice"><option value="voice1">কণ্ঠ ১ (পুরুষ)</option><option value="voice2">কণ্ঠ ২ (পুরুষ)</option></select>' +
      '<div class="tr"><div><label>বাক্যের পর বিরতি: <b class="t-pe">0.5</b> সে.</label><input class="t-pend" type="range" min="0.2" max="1.2" step="0.1" value="0.5"></div>' +
      '<div><label>প্রশ্নের পর বিরতি: <b class="t-pq">0.6</b> সে.</label><input class="t-pqs" type="range" min="0.2" max="1.4" step="0.1" value="0.6"></div></div>' +
      '<button class="tb t-go" type="button">অডিও বানাও</button></div>' +
      '<div class="tc t-stat" hidden><b class="t-sT">তৈরি হচ্ছে…</b><div class="tbar t-sB"><i></i></div><div class="tm t-sD"></div>' +
      '<div class="t-res" hidden><audio class="t-aud" controls></audio><a class="tb t-dl" download="audio.mp3">⬇ ডাউনলোড করুন</a></div></div>' +
      '<div class="tc"><details><summary>🕘 আগের অডিও</summary><div class="t-hl"></div></details></div>' +
      '</div>';
    $(".t-txt").addEventListener("input", estimate);
    $(".t-pend").addEventListener("input", function () { $(".t-pe").textContent = this.value; });
    $(".t-pqs").addEventListener("input", function () { $(".t-pq").textContent = this.value; });
    $(".t-go").addEventListener("click", go);
            built = true;
  }
  function estimate() {
    var n = $(".t-txt").value.trim().length;
    $(".t-cnt").textContent = n ? n + " অক্ষর · আনুমানিক অপেক্ষা ~" + (3 + Math.ceil(n / 250)) + " মিনিট" : "";
  }
  function gh(path, opts) {
    opts = opts || {};
    var h = { Authorization: "Bearer " + tok, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    for (var k in (opts.headers || {})) h[k] = opts.headers[k];
    return fetch("https://api.github.com" + path, { method: opts.method || "GET", body: opts.body, headers: h });
  }
  function setStat(t, d, busy, err) {
    $(".t-stat").hidden = false; var e = $(".t-sT"); e.textContent = t; e.className = "t-sT" + (err ? " te" : "");
    $(".t-sD").textContent = d || ""; $(".t-sB").hidden = !busy;
  }
  function mark(n, s) { for (var i = 0; i < hist.length; i++) if (hist[i].name === n) { hist[i].st = s; jset("drTtsHist", hist); } }
  function loadAudio(n, label) {
    var raw = { headers: { Accept: "application/vnd.github.raw" } };
    return gh("/repos/" + REPO + "/contents/tts-kaggle/out/" + n + ".mp3?ref=" + BR, raw).then(function (r) {
      return r.ok ? r : gh("/repos/" + REPO + "/contents/tts-gen/out/" + n + ".mp3?ref=" + BR, raw);
    }).then(function (r) {
      if (!r.ok) throw new Error("ফাইল নামানো যায়নি (" + r.status + ")");
      return r.blob();
    }).then(function (b) {
      if (urlOld) URL.revokeObjectURL(urlOld);
      urlOld = URL.createObjectURL(b);
      $(".t-aud").src = urlOld; var a = $(".t-dl"); a.href = urlOld; a.download = n + ".mp3";
      $(".t-res").hidden = false; setStat("তৈরি হয়েছে ✅", label || n, false, false);
    });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function poll(n) {
    if (polling[n]) return; polling[n] = 1;
    var t0 = (hist.filter(function (h) { return h.name === n; })[0] || {}).ts || Date.now(), okSeen = 0;
    while (true) {
      try {
        var f = await gh("/repos/" + REPO + "/contents/tts-kaggle/out/" + n + ".mp3?ref=" + BR);
        if (f.status !== 200) f = await gh("/repos/" + REPO + "/contents/tts-gen/out/" + n + ".mp3?ref=" + BR);
        if (f.status === 200) { mark(n, "done"); await loadAudio(n, "ফাইল: " + n + ".mp3"); break; }
        var info = "অপেক্ষা চলছে…";
        var r = await gh("/repos/" + REPO + "/actions/workflows/" + WF + "/runs?event=workflow_dispatch&per_page=15");
        if (r.ok) {
          var j = await r.json(), run = (j.workflow_runs || []).filter(function (x) { return x.display_title === "TTS " + n; })[0];
          if (!run) info = "কাজ সারিতে ঢুকছে…";
          else if (run.status === "queued") info = "সারিতে আছে…";
          else if (run.status === "in_progress") info = "অডিও বানানো চলছে…";
          else if (run.status === "completed") {
            if (run.conclusion === "success") { okSeen++; info = "প্রায় শেষ, ফাইল জমা হচ্ছে…"; if (okSeen > 6) { mark(n, "fail"); setStat("ফাইল পাওয়া গেল না", "কাজ শেষ, কিন্তু ফাইল আসেনি", false, true); break; } }
            else { mark(n, "fail"); setStat("কাজ ব্যর্থ হয়েছে", "GitHub Actions-এ ত্রুটি (" + run.conclusion + "). আবার চেষ্টা করুন।", false, true); break; }
          }
        } else if (r.status === 401 || r.status === 403) { setStat("🔑 টোকেনে Daily-Automation-এর অনুমতি নেই", "অ্যাপের 🔑 টোকেনে Daily-Automation রিপো যোগ করে Actions ও Contents = Read and write দিন (" + r.status + ")।", false, true); break; }
        setStat("তৈরি হচ্ছে…", info + " · " + Math.floor((Date.now() - t0) / 60000) + " মিনিট পার। পাতা বন্ধ করলেও চলবে; পরে \"আগের অডিও\" থেকে নিন।", true, false);
      } catch (e) { setStat("সংযোগে সমস্যা", String(e.message || e) + " — আবার চেষ্টা করছি…", true, false); }
      await sleep(15000);
    }
    delete polling[n];
  }
  async function go() {
    var text = $(".t-txt").value.trim();
    tok = await getTok();
    if (!tok) { setStat("আগে লগইন করুন", "সাইডবার/মেনু থেকে মালিকের লগইন করলেই এখানে কাজ করবে।", false, true); return; }
    if (!text) { setStat("লেখা দিন", "উপরের ঘরে লেখা বসান", false, true); return; }
    var b = $(".t-go"); b.disabled = true; $(".t-res").hidden = true;
    var name = "r" + Date.now().toString(36);
    setStat("কাজ পাঠানো হচ্ছে…", "", true, false);
    try {
      var r = await gh("/repos/" + REPO + "/actions/workflows/" + WF + "/dispatches", { method: "POST", body: JSON.stringify({ ref: BR, inputs: { text: text, voice: $(".t-voice").value, name: name, pause_end: $(".t-pend").value, pause_q: $(".t-pqs").value } }) });
      if (r.status === 401 || r.status === 403 || r.status === 404) throw new Error("🔑 টোকেনে Daily-Automation-এর Actions/Contents অনুমতি নেই (" + r.status + ")। অ্যাপের 🔑 টোকেন একবার এই দুই অনুমতিসহ বদলে নিন।");
      if (r.status !== 204) { var t = await r.text(); throw new Error("পাঠানো যায়নি (" + r.status + ") " + t.slice(0, 120)); }
      hist.unshift({ name: name, ts: Date.now(), snip: text.slice(0, 60), st: "run" }); hist = hist.slice(0, 40); jset("drTtsHist", hist); renderHist();
      poll(name);
    } catch (e) { setStat("পাঠানো যায়নি", String(e.message || e), false, true); }
    b.disabled = false;
  }
  function renderHist() {
    var el = $(".t-hl"); el.innerHTML = "";
    if (!hist.length) { el.innerHTML = '<div class="tm">এখনো কিছু বানানো হয়নি।</div>'; return; }
    hist.forEach(function (h) {
      var d = document.createElement("div"); d.className = "th";
      var l = document.createElement("div"), s = document.createElement("b"), m = document.createElement("div");
      s.textContent = h.snip || h.name; m.className = "tm";
      m.textContent = new Date(h.ts).toLocaleString("bn-BD") + " · " + ({ done: "তৈরি", run: "চলছে", fail: "ব্যর্থ" }[h.st] || "");
      l.appendChild(s); l.appendChild(m);
      var b = document.createElement("button"); b.textContent = h.st === "run" ? "দেখুন" : "শুনুন / ডাউনলোড";
      b.onclick = function () {
        if (h.st === "run") poll(h.name);
        else { setStat("নামানো হচ্ছে…", "", true, false); loadAudio(h.name, h.snip).catch(function (e) { setStat("ব্যর্থ", String(e.message), false, true); }); }
        window.scrollTo(0, 0);
      };
      d.appendChild(l); d.appendChild(b); el.appendChild(d);
    });
  }
  window.DRTTS = {
    show: function () {
      box = document.getElementById("drTts"); if (!box) return;
      if (!built) {  hist = jget("drTtsHist", []); build(); renderHist(); getTok().then(function (t) { tok = t; if (tok) hist.filter(function (h) { return h.st === "run"; }).forEach(function (h) { poll(h.name); }); }); }
    }
  };
})();
