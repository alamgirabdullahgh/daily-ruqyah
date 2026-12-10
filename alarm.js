/* Daily Ruqyah — রুকইয়াহ অডিও অ্যালার্ম + টাইম উইজেট সেটিংসের বোতাম।
   অ্যালার্ম: মেনুর "রুকইয়াহ অডিও অ্যালার্ম" (#alarm) পাতা। সময় ঠিক করলে ফোন নিজে ওই সময়ে বাছা অডিও চালায় (অ্যাপ বন্ধ থাকলেও)।
   নেটিভ অংশ: AudioAlarmPlugin / AlarmStore / RuqyahAudioService (native/*.java)। শুধু ইনস্টল করা অ্যাপে চলে। */
(function () {
  "use strict";
  var C = window.Capacitor;
  var NATIVE = !!(C && C.isNativePlatform && C.isNativePlatform());
  var P = NATIVE && C.Plugins && C.Plugins.AudioAlarm;
  var W = NATIVE && C.Plugins && C.Plugins.TimeWidgetNative;
  var host = document.getElementById("drAlarm");

  function openWidget() {
    if (W && W.openSettings) { W.openSettings().catch(function () {}); return true; }
    alert("টাইম উইজেটের সেটিংস ও হোম স্ক্রিনে বসানো শুধু ইনস্টল করা অ্যাপে চলে।");
    return false;
  }

  /* হোম স্ক্রিনে উইজেট যুক্ত করা: মেনু ও হোম পাতার বোতাম থেকে */
  window.__drPinWidget = function () {
    if (!W || !W.pin) { alert("টাইম উইজেট হোম স্ক্রিনে যুক্ত করা শুধু ইনস্টল করা অ্যাপে চলে।"); return; }
    W.pin().then(function (r) {
      if (r && r.ok === false) alert("এই ফোনের লঞ্চার সরাসরি যুক্ত করতে দেয় না। হোম স্ক্রিনের ফাঁকা জায়গায় চেপে ধরে ‘উইজেট’ থেকে “টাইম উইজেট” বেছে নিন।");
    }).catch(function () {});
  };
  var pn = document.getElementById("drPinNav");
  if (pn) pn.onclick = function (e) {
    e.preventDefault();
    var x = document.getElementById("drClose"); if (x) x.click();
    window.__drPinWidget();
  };

  /* হোম পাতায় কার্ডের নিচের বোতাম */
  var wb = document.getElementById("drWBar"), ws = document.getElementById("drWSet");
  if (wb && ws) {
    if (NATIVE && W) wb.hidden = false;
    ws.onclick = function () {
      if (!W || !W.pin) return;
      W.pin().then(function (r) {
        if (r && r.ok === false) alert("এই ফোনের লঞ্চার সরাসরি বসাতে দেয় না। হোম স্ক্রিনে ফাঁকা জায়গায় চেপে ধরে ‘উইজেট’ থেকে “টাইম উইজেট” বেছে নিন।");
      }).catch(function () {});
    };
  }

  var BD = "০১২৩৪৫৬৭৮৯";
  function bn(s) { return String(s).replace(/[0-9]/g, function (c) { return BD.charAt(+c); }); }
  var DAYS = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহ", "শুক্র", "শনি"];
  var PRESETS = [
    { k: "ruqyah", t: "রুকইয়াহ সংকলন (ফাতিহা, আয়াতুল কুরসী, বাকারার শেষ ২ আয়াত, তিন কুল)", r: [[1, 1, 7], [2, 255, 255], [2, 285, 286], [112, 1, 4], [113, 1, 5], [114, 1, 6]] },
    { k: "kursi", t: "আয়াতুল কুরসী", r: [[2, 255, 255]] },
    { k: "fatiha", t: "সূরা ফাতিহা", r: [[1, 1, 7]] },
    { k: "kul3", t: "তিন কুল (ইখলাস, ফালাক, নাস)", r: [[112, 1, 4], [113, 1, 5], [114, 1, 6]] },
    { k: "bk2", t: "সূরা বাকারার শেষ দুই আয়াত", r: [[2, 285, 286]] },
    { k: "mulk", t: "সূরা আল-মুলক", r: [[67, 1, 30]] },
    { k: "kahf", t: "সূরা আল-কাহফ", r: [[18, 1, 110]] },
    { k: "yasin", t: "সূরা ইয়াসীন", r: [[36, 1, 83]] },
    { k: "baqara", t: "সূরা আল-বাকারা (পুরো)", r: [[2, 1, 286]] },
    { k: "surah", t: "অন্য যেকোনো সূরা (নম্বর দিন)", r: null },
    { k: "file", t: "📁 ফোনের নিজের অডিও ফাইল (অফলাইনে বাজে)", r: null, file: true }
  ];

  var list = [], meta = { exact: true, notif: true, playing: false, battery: true }, info = { playingId: -1, next: {}, nagAt: {} };
  var built = false, adding = false;

  function aud() { return window.__drAud; }
  function build(preset, surahNo) {
    var A = aud();
    if (!A) throw new Error("অডিওর তথ্য পাওয়া যায়নি");
    var ranges = preset.r;
    if (!ranges) {
      var s = Math.max(1, Math.min(114, +surahNo || 1));
      ranges = [[s, 1, A.AYN[s - 1]]];
    }
    var urls = [];
    ranges.forEach(function (r) { for (var a = r[1]; a <= r[2]; a++) urls.push(A.urls(r[0], a)); });
    return urls;
  }
  function when(t) {
    var h = +t.split(":")[0], m = t.split(":")[1];
    var part = h < 4 ? "রাত" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return part + " " + bn(h12) + ":" + bn(m);
  }
  function daysText(d) {
    if (!d || !d.length || d.length === 7) return "প্রতিদিন";
    return d.slice().sort().map(function (x) { return DAYS[x]; }).join(", ");
  }

  async function reload() {
    var r = await P.list();
    list = r.alarms || [];
    meta = { exact: r.exact !== false, notif: r.notif !== false, playing: !!r.playing, battery: r.battery !== false };
    info = { playingId: typeof r.playingId === "number" ? r.playingId : -1, next: r.next || {}, nagAt: r.nagAt || {} };
  }
  async function persist() {
    var r = await P.save({ alarms: list });
    meta.exact = r.exact !== false;
    meta.notif = r.notif !== false;
  }

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function render() {
    host.innerHTML = "";
    var hello = el("div", "dr-hello");
    hello.appendChild(el("b", null, "রুকইয়াহ অডিও অ্যালার্ম"));
    host.appendChild(hello);

    if (!NATIVE || !P) {
      host.appendChild(el("div", "al-note", "এই সুবিধা শুধু ইনস্টল করা অ্যাপে (APK) চলে। ওয়েব সংস্করণে অ্যালার্ম বাজানো যায় না।"));
      return;
    }
    if (!meta.notif) {
      var nb = el("button", "al-warn", "🔔 নোটিফিকেশনের অনুমতি দিন (অডিও চলার সময় বন্ধ করার বোতাম দেখাতে লাগে)");
      nb.type = "button";
      nb.onclick = function () { P.requestNotif(); setTimeout(function () { reload().then(render); }, 4000); };
      host.appendChild(nb);
    }
    if (!meta.exact) {
      var eb = el("button", "al-warn", "⏰ ঠিক সময়ে বাজতে “অ্যালার্ম ও রিমাইন্ডার” অনুমতি দিন");
      eb.type = "button";
      eb.onclick = function () { P.openExactSettings(); };
      host.appendChild(eb);
    }

    if (!meta.battery) {
      var bb = el("button", "al-warn", "🔋 ব্যাটারি সীমাবদ্ধতা বন্ধ করুন (অ্যাপটিকে “Don’t optimize / Unrestricted” দিন, নইলে ফোন অ্যালার্ম আটকে দিতে পারে)");
      bb.type = "button";
      bb.onclick = function () { P.openBatterySettings(); setTimeout(function () { reload().then(render); }, 5000); };
      host.appendChild(bb);
    }

    var top = el("div", "al-top");
    var add = el("button", "al-add", adding ? "✕ বাতিল" : "＋ নতুন অ্যালার্ম");
    add.type = "button";
    add.onclick = function () { adding = !adding; render(); };
    top.appendChild(add);
    if (meta.playing) {
      var st = el("button", "al-stop", "⏹ চলমান অডিও বন্ধ করুন");
      st.type = "button";
      st.onclick = function () { P.stop().then(function () { meta.playing = false; render(); }); };
      top.appendChild(st);
    }
    host.appendChild(top);

    if (adding) host.appendChild(form());

    host.appendChild(diag());
    list.filter(function (a) { return !a.sys; }).sort(function (a, b) { return a.time < b.time ? -1 : 1; }).forEach(function (a) { host.appendChild(card(a)); });

  }

  /* নির্ণয়: আসল অ্যালার্ম-পথে ১ মিনিটের পরীক্ষা ও লগ */
  function diag() {
    var d = el("div", "al-form");
    d.appendChild(el("div", "al-d", "অ্যালার্ম না বাজলে: নিচের বোতাম চেপে অ্যাপ বন্ধ করে ফোন লক করুন, ১ মিনিট অপেক্ষা করুন। তারপর অ্যাপ খুলে “লগ দেখুন” চাপুন।"));
    var row = el("div", "al-top");
    var t = el("button", "al-add", "⏱ ১ মিনিট পরে পরীক্ষা"); t.type = "button";
    t.onclick = function () {
      var a = list[0] || { id: 1, on: true, title: "পরীক্ষা", repeat: 1, urls: [] };
      var q = PRESETS[2];
      var test = { id: -99, on: true, title: "পরীক্ষা: সূরা ফাতিহা", repeat: 1, urls: build(q, 1) };
      P.testIn({ alarm: test, secs: 60 }).then(function () { alert("১ মিনিট পরের পরীক্ষা-অ্যালার্ম বসানো হয়েছে। এখন অ্যাপ বন্ধ করে ফোন লক করুন।"); })
        .catch(function (e) { alert("বসানো যায়নি: " + (e && e.message || "")); });
    };
    row.appendChild(t);
    var lg = el("button", "al-add", "📋 লগ দেখুন"); lg.type = "button";
    var out = el("pre", "al-d"); out.style.whiteSpace = "pre-wrap"; out.style.fontSize = "12px"; out.style.direction = "ltr";
    lg.onclick = function () {
      P.getLog().then(function (r) { out.textContent = (r.log && r.log.length) ? r.log.join("\n") : "এখনো কোনো লগ নেই — অ্যালার্ম একবারও আসেনি।"; })
        .catch(function (e) { out.textContent = "লগ পড়া যায়নি"; });
    };
    row.appendChild(lg);
    d.appendChild(row); d.appendChild(out);
    return d;
  }

  function form() {
    var f = el("div", "al-form");
    var r1 = el("div", "al-row");
    r1.appendChild(el("label", null, "সময়"));
    var tm = el("input"); tm.type = "time"; tm.value = "05:00";
    r1.appendChild(tm);
    f.appendChild(r1);

    var r2 = el("div", "al-row");
    r2.appendChild(el("label", null, "অডিও"));
    var sel = el("select");
    PRESETS.forEach(function (p, i) { var o = el("option", null, p.t); o.value = i; sel.appendChild(o); });
    r2.appendChild(sel);
    f.appendChild(r2);

    var r2b = el("div", "al-row"); r2b.hidden = true;
    r2b.appendChild(el("label", null, "সূরা নং"));
    var sn = el("input"); sn.type = "number"; sn.min = 1; sn.max = 114; sn.value = 1;
    r2b.appendChild(sn);
    f.appendChild(r2b);
    var r2c = el("div", "al-row"); r2c.hidden = true;
    var pk = el("button", "al-add", "অডিও ফাইল বাছুন"); pk.type = "button";
    var pn = el("span", null, "");
    var picked = null;
    pk.onclick = function () {
      P.pickAudio().then(function (r) { picked = r; pn.textContent = " " + r.name; })
        .catch(function (e) { if (!e || e.message !== "বাতিল") pn.textContent = " ফাইল নেওয়া যায়নি"; });
    };
    r2c.appendChild(pk); r2c.appendChild(pn);
    f.appendChild(r2c);
    sel.onchange = function () { var q = PRESETS[+sel.value]; r2b.hidden = !!q.r || !!q.file; r2c.hidden = !q.file; };

    var r3 = el("div", "al-row");
    r3.appendChild(el("label", null, "কতবার"));
    var rp = el("select");
    [1, 2, 3, 5, 7, 11].forEach(function (n) { var o = el("option", null, bn(n) + " বার"); o.value = n; rp.appendChild(o); });
    r3.appendChild(rp);
    f.appendChild(r3);

    var r4 = el("div", "al-days");
    var on = [0, 1, 2, 3, 4, 5, 6];
    DAYS.forEach(function (d, i) {
      var b = el("button", "on", d); b.type = "button";
      b.onclick = function () {
        var k = on.indexOf(i);
        if (k >= 0) { on.splice(k, 1); b.classList.remove("on"); } else { on.push(i); b.classList.add("on"); }
      };
      r4.appendChild(b);
    });
    f.appendChild(r4);

    var msg = el("div", "al-msg");
    f.appendChild(msg);
    var save = el("button", "al-save", "সংরক্ষণ করুন"); save.type = "button";
    save.onclick = async function () {
      if (!on.length) { msg.textContent = "অন্তত একটি দিন বেছে নিন।"; return; }
      var p = PRESETS[+sel.value];
      var urls;
      if (p.file) {
        if (!picked) { msg.textContent = "আগে একটি অডিও ফাইল বাছুন।"; return; }
        urls = [[picked.path]];
        p = { t: "📁 " + picked.name, r: true };
      } else
      try { urls = build(p, sn.value); } catch (e) { msg.textContent = "অডিও তৈরি করা যায়নি: " + e.message; return; }
      var title = p.r ? p.t : "সূরা নং " + bn(sn.value);
      list.push({ id: Math.floor(Date.now() / 1000) % 2000000000, time: tm.value || "05:00", days: on.length === 7 ? [] : on.slice().sort(), on: true, title: title, repeat: +rp.value, urls: urls });
      save.disabled = true;
      try { await persist(); adding = false; render(); } catch (e) { list.pop(); save.disabled = false; msg.textContent = "সংরক্ষণ হয়নি: " + (e && e.message || ""); }
    };
    f.appendChild(save);
    return f;
  }

  function card(a) {
    var c = el("div", "al-card" + (a.on ? "" : " off"));
    var l = el("div", "al-l");
    l.appendChild(el("div", "al-time", when(a.time)));
    l.appendChild(el("div", "al-t", a.title + (a.repeat > 1 ? " · " + bn(a.repeat) + " বার" : "")));
    l.appendChild(el("div", "al-d", daysText(a.days)));
    c.appendChild(l);
    var r = el("div", "al-r");
    var sw = el("label", "al-sw"); var cb = el("input"); cb.type = "checkbox"; cb.checked = !!a.on;
    cb.onchange = async function () { a.on = cb.checked; try { await persist(); } catch (e) {} render(); };
    sw.appendChild(cb); sw.appendChild(el("i"));
    r.appendChild(sw);
    var pl = el("button", "al-i", "▶"); pl.type = "button"; pl.title = "এখনই চালিয়ে দেখুন";
    pl.onclick = function () { P.testPlay({ alarm: a }).then(function () { meta.playing = true; render(); }).catch(function (e) { alert("চালানো যায়নি: " + (e && e.message || "")); }); };
    r.appendChild(pl);
    var del = el("button", "al-i", "🗑"); del.type = "button"; del.title = "মুছুন";
    del.onclick = async function () {
      if (!confirm("এই অ্যালার্মটি মুছে ফেলবেন?")) return;
      try { var u0 = a.urls && a.urls[0] && a.urls[0][0]; if (u0 && u0.indexOf("/alarm_audio/") > 0) P.removeFile({ path: u0 }); } catch (e) {}
      list = list.filter(function (x) { return x.id !== a.id; });
      try { await persist(); } catch (e) {}
      render();
    };
    r.appendChild(del);
    c.appendChild(r);
    return c;
  }


  /* ───────── অটোমেটিক অ্যালার্ম (হোমের দুই লাইনের কার্ড) ─────────
     ডিফল্টে সবসময় চালু; টগলে বন্ধ/চালু। সময়ের হিসাব ও বাজানো নেটিভ অংশে (অ্যাপ বন্ধ থাকলেও চলে)।
     ১) সূরা বাকারা: প্রতিদিন সূর্যোদয়ের ৩০ মিনিট আগে, আর সূর্যাস্তের ৪০ মিনিট আগে (আসরের পরে) — শেষ না হওয়া পর্যন্ত থামে না।
     ২) জাদু রিনিউ বন্ধের অডিও: প্রতিদিন রাত ১০টায়; বন্ধ করলে ৩০ মিনিট পরে আবার বাজে; টগল বন্ধ করলে আর কখনো নয়।
     অডিওর আয়াত-তালিকা বদলাতে শুধু নিচের JADU_RANGES বদলালেই হয় (এখন: আগে থেকে থাকা "রুকইয়াহ সংকলন")। */
  var SYS_V = 2;
  /* জাদু রিনিউ বন্ধের অডিও (ঘুমের সময় মাথার কাছে): নতুন কোনো অডিও ফাইল তৈরি হয় না — আগে থেকে থাকা আয়াতের অডিও পরপর বাজে।
     ক্রম: সুরক্ষা (আয়াতুল কুরসী — "তন্দ্রাও নিদ্রা তাঁকে স্পর্শ করে না", তিন কুল) → জাদু বাতিলের আয়াত → ঘুম → স্বপ্ন → খাওয়া (শয়তানের পদাঙ্ক ও আল্লাহর নামে খাওয়া)।
     আয়াত বাছাই খসড়া: আলেমদের পর্যালোচনা নিন। */
  var JADU_RANGES = [
    [2, 255, 255], [112, 1, 4], [113, 1, 5], [114, 1, 6],
    [2, 102, 102], [7, 117, 122], [10, 79, 82], [20, 69, 69], [26, 45, 45],
    [3, 154, 154], [8, 11, 11], [78, 9, 9], [25, 47, 47], [30, 23, 23], [39, 42, 42], [6, 60, 60], [18, 18, 18],
    [12, 4, 6], [12, 43, 44], [37, 102, 102], [48, 27, 27], [8, 43, 43],
    [2, 168, 168], [2, 172, 172], [6, 118, 121],
    [2, 285, 286]
  ];
  var SYS = [
    { id: 9101, g: "baq", title: "সূরা বাকারা (সূর্যোদয়ের আগে)", rel: "sunrise", off: -30, persist: true, ranges: [[2, 1, 286]] },
    { id: 9102, g: "baq", title: "সূরা বাকারা (সূর্যাস্তের আগে)", rel: "sunset", off: -40, notBefore: "asr", persist: true, ranges: [[2, 1, 286]] },
    { id: 9201, g: "jadu", title: "জাদু রিনিউ বন্ধের অডিও", time: "22:00", nag: 30, ranges: JADU_RANGES }
  ];
  function prefOff(g) { try { return localStorage.getItem("drsys_off_" + g) === "1"; } catch (e) { return false; } }
  function setPrefOff(g, off) { try { localStorage.setItem("drsys_off_" + g, off ? "1" : "0"); } catch (e) { } }
  /* সময় এডিট: ব্যবহারকারীর বদলানো সময়/আবার-বাজার মিনিট ফোনে (localStorage) থাকে; না থাকলে ডিফল্ট (সূর্যোদয়/সূর্যাস্ত-ভিত্তিক বা রাত ১০টা) */
  function cfgAll() { try { return JSON.parse(localStorage.getItem("drsys_cfg") || "{}") || {}; } catch (e) { return {}; } }
  function cfgSet(id, c) { var o = cfgAll(); if (c && (c.time || c.nag)) o[id] = c; else delete o[id]; try { localStorage.setItem("drsys_cfg", JSON.stringify(o)); } catch (e) { } }
  function cfgOf(d) { var c = cfgAll()[d.id] || {}; return { time: /^\d{1,2}:\d{2}$/.test(c.time || "") ? c.time : "", nag: +c.nag > 0 ? Math.min(+c.nag, 720) : 0 }; }
  function sig(d) { var c = cfgOf(d); return c.time + "|" + c.nag; }
  function sysBuild(d, on) {
    var c = cfgOf(d);
    var a = { id: d.id, sys: d.g, v: SYS_V, sig: sig(d), on: on, title: d.title, repeat: 1, days: [], time: c.time || d.time || "00:00", urls: build({ r: d.ranges }) };
    if (d.rel && !c.time) { a.rel = d.rel; a.off = d.off; if (d.notBefore) a.notBefore = d.notBefore; }
    if (d.persist) a.persist = true;
    if (d.nag) a.nag = c.nag || d.nag;
    return a;
  }
  var sysBusy = false, sysDone = false;
  async function sysEnsure() {
    if (!(NATIVE && P) || sysBusy) return;
    sysBusy = true;
    try {
      await reload();
      var changed = false;
      SYS.forEach(function (d) {
        var i = -1;
        for (var k = 0; k < list.length; k++) if (list[k].id === d.id) { i = k; break; }
        if (i < 0) { list.push(sysBuild(d, !prefOff(d.g))); changed = true; }
        else if (list[i].v !== SYS_V || (list[i].sig || "|0") !== sig(d)) { list[i] = sysBuild(d, list[i].on !== false); changed = true; }   // সংজ্ঞা বদলালে নতুনটা বসে, চালু/বন্ধ অবস্থা থাকে
      });
      if (changed) await persist();
      sysDone = true;
    } catch (e) { } finally { sysBusy = false; }
  }
  function ids(g) { return SYS.filter(function (d) { return d.g === g; }).map(function (d) { return d.id; }); }
  async function sysToggle(g, on) {
    setPrefOff(g, !on);
    if (!(NATIVE && P)) return;
    await sysEnsure();
    await reload();
    var mine = ids(g);
    list.forEach(function (a) { if (mine.indexOf(a.id) >= 0) a.on = on; });
    await persist();
    if (!on) {
      try { await reload(); } catch (e) { }
      if (mine.indexOf(info.playingId) >= 0) {
        try { await P.stop({ nonag: true }); } catch (e) { }
        setTimeout(async function () { try { await reload(); if (mine.indexOf(info.playingId) >= 0) await P.stop({ nonag: true }); } catch (e) { } sysPaint(); }, 800);
      }
    }
  }
  function nextText(ms) {
    var d = new Date(ms), n = new Date(), t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
    var day = ms < t0 + 864e5 ? "আজ " : ms < t0 + 2 * 864e5 ? "কাল " : bn(d.getDate()) + "/" + bn(d.getMonth() + 1) + " ";
    return day + when(("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2));
  }
  var sysCard = null, sysTimer = 0;
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  var ICON_STOP = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
  function paintStop(b, playing) { b.innerHTML = playing ? ICON_STOP : ICON_PLAY; b.setAttribute("aria-label", playing ? "অডিও বন্ধ করুন" : "অডিও চালু করুন"); b.title = playing ? "অডিও বন্ধ" : "অডিও চালু"; b.setAttribute("data-on", playing ? "1" : "0"); }
  function sysPaint() {
    if (!sysCard) return;
    ["baq", "jadu"].forEach(function (g) {
      var row = sysCard.querySelector('[data-g="' + g + '"]'); if (!row) return;
      var cb = row.querySelector("input"), sub = row.querySelector(".dsy-s");
      var mine = ids(g), now = Date.now();
      var on = !prefOff(g);
      if (NATIVE && P) {
        var found = list.filter(function (a) { return mine.indexOf(a.id) >= 0; });
        if (found.length) on = found.some(function (a) { return a.on !== false; });
      }
      cb.checked = on;
      row.classList.toggle("off", !on);
      var playing = NATIVE && P && mine.indexOf(info.playingId) >= 0;
      row.classList.toggle("play", !!playing);
      var sb2 = row.querySelector(".dsy-stop"); if (sb2) paintStop(sb2, !!playing);
      if (!(NATIVE && P)) { sub.textContent = "অ্যালার্ম শুধু ইনস্টল করা অ্যাপে বাজে"; return; }
      if (playing) { sub.textContent = "▶ বাজছে — বন্ধ করতে এখানে চাপুন"; return; }
      if (!on) { sub.textContent = "বন্ধ আছে"; return; }
      var nag = 0, nx = 0;
      mine.forEach(function (id) {
        var g2 = +info.nagAt[id] || 0; if (g2 > now && (!nag || g2 < nag)) nag = g2;
        var n2 = +info.next[id] || 0; if (n2 > now && (!nx || n2 < nx)) nx = n2;
      });
      sub.textContent = nag ? "আবার বাজবে: " + nextText(nag) : nx ? "পরের বার: " + nextText(nx) : "—";
    });
  }
  async function sysRefresh() {
    if (NATIVE && P) { if (!sysDone) await sysEnsure(); try { await reload(); } catch (e) { } }
    sysPaint();
  }
  /* সময় এডিটর: ✎ চাপলে কার্ডের নিচে খোলে। সূরা বাকারা: সকাল/বিকালের নির্দিষ্ট সময় (খালি = সূর্যোদয়ের ৩০ মিনিট আগে / সূর্যাস্তের ৪০ মিনিট আগে)।
     জাদু রিনিউ বন্ধ: রাতের সময় + কত মিনিট পরে আবার বাজবে। "ডিফল্ট" চাপলে সব আগের নিয়মে ফেরে। */
  function sysEditor(sec, g, host) {
    host.textContent = "";
    if (host.getAttribute("data-g") === g && host.getAttribute("data-open") === "1") { host.removeAttribute("data-open"); host.hidden = true; return; }
    host.setAttribute("data-g", g); host.setAttribute("data-open", "1"); host.hidden = false;
    var defs = SYS.filter(function (d) { return d.g === g; }), fields = [];
    function row(label, node) { var r = el("label", "dsy-ef"); r.appendChild(el("span", "", label)); r.appendChild(node); host.appendChild(r); }
    /* সময় হাতে টাইপ: ঘণ্টা (১–১২) : মিনিট + AM/PM চাপ-বোতাম। ঘড়ি-বাছাই নেই। val() "HH:MM" (২৪ ঘণ্টা) দেয়; দুটো ঘর খালি = ডিফল্ট ("") */
    function bd(x) { return String(x || "").replace(/[০-৯]/g, function (d) { return "০১২৩৪৫৬৭৮৯".indexOf(d); }).replace(/\D/g, ""); }
    function tin(v) {
      var w = el("span", "dsy-tm"), h = el("input"), m = el("input"), ap = el("button", "dsy-ap"), pm = false;
      [h, m].forEach(function (i) { i.type = "text"; i.inputMode = "numeric"; i.maxLength = 2; i.autocomplete = "off"; i.onfocus = function () { try { i.select(); } catch (e) { } }; });
      h.placeholder = "ঘ."; m.placeholder = "মি."; ap.type = "button";
      function paint() { ap.textContent = pm ? "PM" : "AM"; }
      ap.onclick = function () { pm = !pm; paint(); };
      if (v) { var p = String(v).split(":"), H = +p[0] || 0; pm = H >= 12; h.value = String(H % 12 === 0 ? 12 : H % 12); m.value = ("0" + (+p[1] || 0)).slice(-2); }
      paint();
      w.appendChild(h); w.appendChild(el("b", "", ":")); w.appendChild(m); w.appendChild(ap);
      w.val = function () {
        var hs = bd(h.value), ms = bd(m.value);
        if (!hs && !ms) return "";
        var H = parseInt(hs || "0", 10), M = parseInt(ms || "0", 10);
        if (!(H >= 1 && H <= 12) || !(M >= 0 && M <= 59)) return null;
        H = H % 12; if (pm) H += 12;
        return ("0" + H).slice(-2) + ":" + ("0" + M).slice(-2);
      };
      return w;
    }
    host.appendChild(el("b", "dsy-eh", g === "baq" ? "সূরা বাকারার সময়" : "জাদু রিনিউ বন্ধের সময়"));
    defs.forEach(function (d) {
      var c = cfgOf(d), i = tin(c.time || (g === "jadu" ? d.time : ""));
      var lab = g === "baq" ? (d.rel === "sunrise" ? "সকালে (খালি = সূর্যোদয়ের ৩০ মি. আগে)" : "বিকালে (খালি = সূর্যাস্তের ৪০ মি. আগে)") : "রোজ রাতে";
      row(lab, i); fields.push({ d: d, t: i });
    });
    var nagIn = null;
    if (g === "jadu") { nagIn = el("input"); nagIn.type = "text"; nagIn.inputMode = "numeric"; nagIn.maxLength = 3; nagIn.value = String(cfgOf(defs[0]).nag || defs[0].nag); row("বন্ধ করলে আবার বাজবে (মিনিট পরে)", nagIn); }
    var bar = el("div", "dsy-eb"), ok = el("button", "dsy-ok", "সংরক্ষণ"), df = el("button", "dsy-df", "ডিফল্ট"), cl = el("button", "dsy-cl", "বন্ধ");
    [ok, df, cl].forEach(function (b) { b.type = "button"; bar.appendChild(b); });
    host.appendChild(bar);
    var msg = el("small", "dsy-em", ""); host.appendChild(msg);
    async function apply() {
      try { await sysEnsure(); await sysRefresh(); } catch (e) { }
      msg.textContent = "✔ সংরক্ষিত";
    }
    ok.onclick = function () {
      var vals = fields.map(function (f) { return f.t.val(); });
      if (vals.some(function (v) { return v === null; })) { msg.style.color = "#b3261e"; msg.textContent = "সময় ঠিক নয়: ঘণ্টা ১–১২, মিনিট ০–৫৯ লিখুন"; return; }
      msg.style.color = "";
      fields.forEach(function (f, k) {
        var nv = nagIn ? Math.max(1, Math.min(720, parseInt(bd(nagIn.value), 10) || f.d.nag)) : 0;
        var t = vals[k];
        if (g === "jadu" && t === f.d.time) t = "";
        cfgSet(f.d.id, { time: t, nag: nv && nv !== f.d.nag ? nv : 0 });
      });
      apply();
    };
    df.onclick = function () { fields.forEach(function (f) { cfgSet(f.d.id, null); }); host.removeAttribute("data-open"); host.hidden = true; apply(); };
    cl.onclick = function () { host.removeAttribute("data-open"); host.hidden = true; };
  }
  /* অডিও প্লে/পজ: ব্রাউজারের নিজস্ব <audio controls> প্লেয়ার (শুধু প্লে/পজ অংশ দেখা যায়, CSS-এ ছোট করা)। চাপলে সঙ্গে সঙ্গে চলে/থামে, ফোনের মিডিয়া ভলিউম বাড়ানো-কমানো নিজে নিজে মানে — আলাদা কোড লাগে না।
     আয়াত একটার পর একটা চলে (ফোনে ফাইল থাকলে সেটা, না থাকলে নেট থেকে); একটা চালালে অন্যটা থামে এবং বাজতে থাকা অ্যালার্মও বন্ধ হয়। */
  function sysAudio0(g) {
    var A = aud(), d = SYS.filter(function (x) { return x.g === g; })[0];
    var au = document.createElement("audio");
    au.controls = true; au.preload = "none"; au.className = "dsy-au";
    au.setAttribute("controlsList", "nodownload noplaybackrate nofullscreen");
    au.setAttribute("aria-label", g === "baq" ? "সূরা বাকারা — চালান/থামান" : "জাদু রিনিউ বন্ধের অডিও — চালান/থামান");
    if (!A || !d) return au;
    var items = []; d.ranges.forEach(function (r) { for (var a = r[1]; a <= r[2]; a++) items.push([r[0], a]); });
    var idx = 0, cand = [], ci = 0, fails = 0, want = false;
    async function load(i) {
      idx = i; ci = 0; cand = [];
      var s = items[i][0], a = items[i][1];
      try { var lu = A.local && await A.local(s, a); if (lu) cand.push(lu); } catch (e) { }
      cand.push.apply(cand, A.urls(s, a));
      au.src = cand[0];
    }
    au.src = A.urls(items[0][0], items[0][1])[0];   // শুরুতেই একটা ঠিকানা, নইলে প্লে বাটন অচল থাকে (preload=none, তাই নামে না)
    setTimeout(function () { if (!want && idx === 0) load(0).catch(function () { }); }, 300);
    au.addEventListener("play", function () {
      want = true;
      document.querySelectorAll("audio").forEach(function (o) { if (o !== au) { try { o.pause(); } catch (e) { } } });
      if (NATIVE && P) { try { P.stop({ nonag: false }); } catch (e) { } }
    });
    au.addEventListener("pause", function () { if (!au.ended) want = false; });
    au.addEventListener("playing", function () { fails = 0; });
    au.addEventListener("ended", function () {
      if (idx + 1 < items.length) load(idx + 1).then(function () { return au.play(); }).catch(function () { });
      else { want = false; load(0).catch(function () { }); }
    });
    au.addEventListener("error", function () {
      if (!want) return;
      if (++ci < cand.length) { au.src = cand[ci]; au.play().catch(function () { }); return; }
      if (++fails >= 3 || idx + 1 >= items.length) { want = false; fails = 0; return; }   // নেট/ফাইল নেই: তিন আয়াত পরপর ব্যর্থ হলে থামে
      load(idx + 1).then(function () { return au.play(); }).catch(function () { });
    });
    return au;
  }
  /* প্লে/পজ: নিজস্ব গোল বাটন (ব্রাউজারের প্লেয়ার নয়) — সব ব্রাউজারে (অপেরা, ক্রোম, ওয়েবভিউ) একই দেখায়; পেছনে লুকানো <audio> */
  function sysAudio(g) {
    var au = sysAudio0(g);
    if (NATIVE) return au;   // অ্যাপ: আগের মতো অ্যান্ড্রয়েডের নিজস্ব প্লেয়ার, বদলায়নি
    au.controls = false;     // শুধু ব্রাউজারে: নিজস্ব বাটন (ব্রাউজারের প্লেয়ার চওড়া হয়ে পেজ ছাপিয়ে যেত)
    var w = document.createElement("span"), b = document.createElement("button");
    b.type = "button"; b.className = "dsy-pp";
    function paint() { var on = !au.paused; b.innerHTML = on ? ICON_STOP : ICON_PLAY; b.setAttribute("aria-label", on ? "অডিও থামান" : "অডিও চালান"); }
    b.onclick = function () { if (au.paused) { var r = au.play(); if (r && r.catch) r.catch(function () { }); } else au.pause(); };
    ["play", "pause", "playing", "ended", "emptied"].forEach(function (ev) { au.addEventListener(ev, paint); });
    paint(); w.appendChild(b); w.appendChild(au); return w;
  }

  /* ===== কিবলা কম্পাস (অটোমেটিক এলার্ম কার্ডের দ্বিতীয় ট্যাব) =====
     কিবলার দিক = আপনার অবস্থান থেকে কাবার (২১.৪২২৫°উ, ৩৯.৮২৬২°পূ) বেয়ারিং। অবস্থান: উইজেটের জমানো লোকেশন, নইলে ফোনের GPS, নইলে ঢাকা।
     কম্পাস: ফোনের সেন্সর (deviceorientationabsolute / webkitCompassHeading)। সেন্সর না পেলে শুধু দিকের কোণ দেখায়। */
  function kiblaPane() {
    var root = el("div", "dsy-kb"), KA = [21.4225, 39.8262];
    root.innerHTML = '<svg viewBox="0 0 200 200" class="dsy-cmp" role="img" aria-label="কিবলা কম্পাস"><g class="dsy-dial"><circle cx="100" cy="100" r="92" class="dsy-ring"/>' +
      (function () { var t = ""; for (var i = 0; i < 36; i++) { var big = i % 9 === 0; t += '<line x1="100" y1="' + (big ? 10 : 12) + '" x2="100" y2="' + (big ? 20 : 17) + '" transform="rotate(' + (i * 10) + ' 100 100)" class="dsy-tk"/>'; } return t; })() +
      '<text x="100" y="52" class="dsy-dn" text-anchor="middle">উত্তর</text><text x="142" y="108" class="dsy-dc" text-anchor="middle">পূর্ব</text><text x="100" y="170" class="dsy-dc" text-anchor="middle">দক্ষিণ</text><text x="58" y="108" class="dsy-dc" text-anchor="middle">পশ্চিম</text>' +
      '<g class="dsy-q"><line x1="100" y1="100" x2="100" y2="40" class="dsy-ql"/><text x="100" y="38" text-anchor="middle" class="dsy-qk">🕋</text></g></g>' +
      '<path d="M100 2l-8 13h16z" class="dsy-fix"/><circle cx="100" cy="100" r="5" class="dsy-hub"/></svg>';
    var info = el("div", "dsy-kt", "অবস্থান খোঁজা হচ্ছে…"), sub = el("small", "dsy-ks", ""), btn = el("button", "dsy-kbtn", "কম্পাস চালু করুন"); btn.type = "button";
    var kx = el("div", "dsy-kx"); kx.appendChild(info); kx.appendChild(sub); kx.appendChild(btn); root.appendChild(kx);
    var dial = root.querySelector(".dsy-dial"), q = root.querySelector(".dsy-q");
    var bearing = null, locName = "", heading = null, hs = null, on = false, raf = 0, gotSensor = false, chk = 0, locTried = false;
    function rad(d) { return d * Math.PI / 180; }
    function calc(la, ln) {
      var f1 = rad(la), f2 = rad(KA[0]), dl = rad(KA[1] - ln);
      var y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
      bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
      q.setAttribute("transform", "rotate(" + bearing.toFixed(1) + " 100 100)");
      paint();
    }
    function paint() {
      if (bearing == null) return;
      var base = "কিবলা: উত্তর থেকে " + bn(Math.round(bearing)) + "°";
      if (heading == null) { info.textContent = base; sub.textContent = (locName ? locName : ""); root.classList.remove("ok"); return; }
      var d = ((bearing - hs + 540) % 360) - 180, ok = Math.abs(d) <= 4;
      info.textContent = ok ? "✔ কিবলার দিকে মুখ করে আছেন" : base;
      sub.textContent = locName;
      root.classList.toggle("ok", ok);
    }
    function frame() { raf = 0; if (heading == null) return; if (hs == null) hs = heading; else hs = (hs + ((((heading - hs) + 540) % 360) - 180) * 0.25 + 360) % 360; dial.setAttribute("transform", "rotate(" + (-hs).toFixed(1) + " 100 100)"); paint(); }
    function onO(e) {
      if (!root.isConnected) { stop(); return; }
      var h = null;
      if (e.webkitCompassHeading != null) h = e.webkitCompassHeading;
      else if ((e.absolute || e.type === "deviceorientationabsolute") && e.alpha != null) h = (360 - e.alpha) % 360;
      if (h == null || !isFinite(h)) return;
      gotSensor = true; heading = h; if (!raf) raf = requestAnimationFrame(frame);
    }
    function loc() {
      if (locTried) return; locTried = true;
      var have = false;
      try { var j = JSON.parse(localStorage.getItem("drw_loc")); if (j && isFinite(j.lat) && isFinite(j.lng)) { have = true; locName = ""; calc(+j.lat, +j.lng); } } catch (e) { }
      var fb = function () { if (!have) { have = true; locName = "ঢাকা ধরে"; calc(23.8103, 90.4125); } };
      if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { have = true; locName = ""; calc(p.coords.latitude, p.coords.longitude); }, fb, { timeout: 10000, maximumAge: 600000 }); else fb();
    }
    function listen() {
      window.addEventListener("deviceorientationabsolute", onO, true); window.addEventListener("deviceorientation", onO, true);
      clearTimeout(chk); chk = setTimeout(function () { if (!gotSensor && on) { sub.textContent = (locName ? locName + " · " : "") + "কম্পাস সেন্সর পাওয়া যায়নি"; } }, 3500);
    }
    function start() {
      loc();
      if (on) return; on = true; btn.textContent = "কম্পাস বন্ধ করুন"; paint();
      var DOE = window.DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === "function") { DOE.requestPermission().then(function () { listen(); }).catch(function () { listen(); }); }
      else listen();
    }
    function stop() {
      on = false; btn.textContent = "কম্পাস চালু করুন"; clearTimeout(chk);
      window.removeEventListener("deviceorientationabsolute", onO, true); window.removeEventListener("deviceorientation", onO, true);
      heading = hs = null; gotSensor = false; dial.setAttribute("transform", "rotate(0 100 100)"); root.classList.remove("ok"); paint();
    }
    btn.onclick = function () { if (on) stop(); else start(); };
    return { root: root, start: function () { loc(); start(); }, stop: stop };
  }

  /* ===== আজান (অটোমেটিক এলার্ম কার্ডের তৃতীয় ট্যাব): ফজরের আজান অনলাইন থেকে চলে; সাধারণ আজান অ্যাপের ভেতরের ফাইল (dua/adhan.mp3, অফলাইনে বাজে); ফজরের আজানে "আস-সালাতু খাইরুম মিনান নাউম" থাকে ===== */
  var AZ = [
    { k: "fajr", n: "ফজরের আজান", s: "", u: "https://raw.githubusercontent.com/AalianKhan/adhans/master/adhan_fajr.mp3" },
    { k: "norm", n: "সাধারণ আজান", s: "", u: "dua/adhan.mp3" }
  ];
  function adhanPane() {
    var root = el("div", "dsy-az"), au = new Audio(), cur = null, rows = {};
    au.preload = "none";
    AZ.forEach(function (x) {
      var r = el("div", "dsy-azr"), t = el("div", "dsy-azt"), b = el("button", "dsy-azb"); b.type = "button";
      var st = el("b", "", x.n); t.appendChild(st);
      b.innerHTML = ICON_PLAY; b.setAttribute("aria-label", x.n + " চালান");
      r.appendChild(t); r.appendChild(b); root.appendChild(r); rows[x.k] = { r: r, b: b, st: st, s0: x.n };
      b.onclick = function () {
        if (cur === x.k) { stop(); return; }
        stop(); cur = x.k; rows[x.k].r.classList.add("on"); rows[x.k].b.innerHTML = ICON_STOP; rows[x.k].st.textContent = "লোড…";
        au.src = x.u; var p = au.play(); if (p && p.catch) p.catch(function () { if (cur === x.k) { rows[x.k].st.textContent = "চালানো যায়নি"; reset(true); setTimeout(function () { rows[x.k].st.textContent = rows[x.k].s0; }, 2500); } });
      };
    });
    function reset(keepMsg) { if (cur && rows[cur]) { var o = rows[cur]; o.r.classList.remove("on"); o.b.innerHTML = ICON_PLAY; if (!keepMsg) o.st.textContent = o.s0; } cur = null; }
    function stop() { try { au.pause(); } catch (e) { } try { au.removeAttribute("src"); au.load(); } catch (e) { } reset(false); }
    au.addEventListener("playing", function () { if (cur && rows[cur]) rows[cur].st.textContent = "চলছে…"; });
    au.addEventListener("ended", function () { reset(false); });
    au.addEventListener("error", function () { if (cur && rows[cur] && au.getAttribute("src")) { var kk = cur; rows[kk].st.textContent = "লোড হয়নি"; reset(true); setTimeout(function () { rows[kk].st.textContent = rows[kk].s0; }, 2500); } });
    window.addEventListener("hashchange", function () { var h = location.hash; if (h && h !== "#" && h !== "#home" && h !== "#/home") stop(); });
    return { root: root, stop: stop };
  }
  /* হোম পাতার নিচের কার্ড: নিচের কার্ডের পরে, নেভিগেশন বারের উপরে */
  window.__drSysCard = function (H) {
    try {
      var grid = H.querySelector(".drq-grid") || H;
      /* হোমের কার্ড ও সাইডবারের #sys পাতার কার্ড দুটোই থাকতে পারে: আবার ডাকলে যেটা এখন দেখা যাচ্ছে সেটাই চালু রাখি */
      var ex = grid.querySelector(".drq-sys"); if (ex) { sysCard = ex; sysRefresh(); return; }
      var sec = el("section", "drq-card drq-sys drq-tabcard");
      /* ট্যাব: অটোমেটিক এলার্ম | কিবলা | আজান — বদনজর·জাদু·জিন কার্ডের মতোই (ট্যাব বদলানোর কাজ home.js-এর সাধারণ হ্যান্ডলারে) */
      var tabs = el("h3", "drq-tabs dsy-tabs"); tabs.setAttribute("role", "tablist");
      ["অটোমেটিক এলার্ম", "কিবলা", "আজান"].forEach(function (n, i) { var tb = el("button", "drq-tab" + (i ? "" : " on"), n); tb.type = "button"; tb.setAttribute("role", "tab"); tb.setAttribute("data-t", String(i)); tb.setAttribute("aria-selected", i ? "false" : "true"); tabs.appendChild(tb); });
      sec.appendChild(tabs);
      var p0 = el("div", "dsy-pane"); p0.setAttribute("data-pane", "0"); sec.appendChild(p0);
      var two = el("div", "dsy-two"); p0.appendChild(two);
      var edHost = el("div", "dsy-edit"); edHost.hidden = true; p0.appendChild(edHost);
      var kb = kiblaPane(), az = adhanPane();
      kb.root.setAttribute("data-pane", "1"); kb.root.hidden = true; sec.appendChild(kb.root);
      az.root.setAttribute("data-pane", "2"); az.root.hidden = true; sec.appendChild(az.root);
      tabs.addEventListener("click", function (e) {
        var tb = e.target.closest && e.target.closest(".drq-tab"); if (!tb) return;
        var k = tb.getAttribute("data-t"); if (k !== "2") az.stop(); if (k === "1") kb.start(); else kb.stop();
      });
      [["baq", "সূরা বাকারা"], ["jadu", "জাদু রিনিউ বন্ধ"]].forEach(function (x) {
        var row = el("div", "dsy-row"); row.setAttribute("data-g", x[0]);
        var tx = el("div", "dsy-t"); tx.setAttribute("role", "button"); tx.tabIndex = 0;
        tx.appendChild(el("b", "dsy-fit", x[1]));
        tx.appendChild(el("small", "dsy-s dsy-fit", ""));
        tx.onclick = async function () {
          if (!row.classList.contains("play")) { sysEditor(sec, x[0], edHost); return; }
          try { await P.stop({ nonag: false }); } catch (e) { }
          setTimeout(sysRefresh, 400);
        };
        var sw = el("label", "dsy-sw"); var cb = el("input"); cb.type = "checkbox"; cb.checked = true; cb.setAttribute("aria-label", "অটোমেটিক এলার্ম " + x[1]);
        cb.onchange = async function () {
          var want = cb.checked;
          try { await sysToggle(x[0], want); } catch (e) { cb.checked = !want; setPrefOff(x[0], want); }
          sysRefresh();
        };
        sw.appendChild(cb); sw.appendChild(el("i"));
        /* অডিও: ব্রাউজারের নিজস্ব প্লেয়ারের প্লে/পজ (sysAudio) */
        var stp = el("span", "dsy-aw" + (NATIVE ? "" : " dsy-web")); stp.appendChild(sysAudio(x[0]));   // জানালা: প্লেয়ারের বাম প্রান্তের প্লে/পজ অংশটুকুই দেখা যায়
        if (x[0] === "baq") { row.appendChild(stp); row.appendChild(tx); row.appendChild(sw); }
        else { row.appendChild(sw); row.appendChild(tx); row.appendChild(stp); }
        two.appendChild(row);
      });
      grid.appendChild(sec);
      sysCard = sec;
      sysPaint();
      sysRefresh();
      if (!sysTimer) sysTimer = setInterval(function () {
        if (document.hidden || !sysCard || !sysCard.isConnected || sysCard.closest("[hidden]")) return;
        sysRefresh();
      }, 2500);
    } catch (e) { }
  };
  window.DRSYS = { ensure: sysEnsure, refresh: sysRefresh };
  /* alarm.js দেরিতে (defer) লোড হয়: হোম আগেই আঁকা হয়ে গেলে নিচের কার্ডটা এখানে বসাই */
  { var H0 = document.getElementById("drLanding"); if (H0 && H0.querySelector(".drq-grid")) window.__drSysCard(H0); }
  /* সাইডবারের অটোমেটিক এলার্ম / কিবলা / আজান: #sys/0, #sys/1, #sys/2 পাতা (আগে হোমের নিচের কার্ডে ছিল) */
  window.__drSysPage = function (idx) {
    var host = document.getElementById("drSys"); if (!host) return;
    if (!host.querySelector(".drq-sys")) {
      host.innerHTML = '<div class="drq-grid"></div>';
      window.__drSysCard(host);
      host.addEventListener("click", function (e) {
        var tb = e.target.closest && e.target.closest(".drq-tab"); if (!tb) return;
        var k = tb.getAttribute("data-t"), cd = tb.closest(".drq-tabcard") || host;
        cd.querySelectorAll(".drq-tab").forEach(function (x) { var on = x === tb; x.classList.toggle("on", on); x.setAttribute("aria-selected", on ? "true" : "false"); });
        cd.querySelectorAll("[data-pane]").forEach(function (u) { u.hidden = u.getAttribute("data-pane") !== k; });
      });
    }
    var sc = host.querySelector(".drq-sys"); if (sc) sysCard = sc;
    var tabs = host.querySelectorAll(".drq-tab"), t = tabs[+idx || 0];
    if (t) t.click();
    sysRefresh();
  };
  document.addEventListener("visibilitychange", function () { if (!document.hidden) sysRefresh(); });
  window.addEventListener("hashchange", function () { setTimeout(sysRefresh, 150); });

  window.DRALARM = {
    openWidget: openWidget,
    show: async function () {
      if (!host) return;
      if (NATIVE && P) { try { await reload(); } catch (e) {} }
      render();
    }
  };
})();
