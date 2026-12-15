/* ডেইলি রুকিয়া — অ্যাকাউন্ট (Firebase Auth + Firestore, শুধু REST; কোনো SDK/CDN লাগে না)
   কী সিঙ্ক হয়: ✂ কাস্টমাইজের তিনটি জমা — drEd, drDgEd, drGdEd (localStorage)। নোট ইত্যাদি সিঙ্ক হয় না।
   ক্লাউডে: users/<uid>/data/custom (Firestore নিয়ম: প্রত্যেকে শুধু নিজের users/<uid>)।
   Firebase ওয়েব কনফিগ গোপন চাবি নয়; নিরাপত্তা আসে Firestore নিয়ম থেকে। */
(function () {
  "use strict";
  var CFG = { apiKey: "AIzaSyBNZBfBhLvoYuR67tladiSPwdz35ladI7Q", projectId: "my-agent-514201" };
  var KEYS = ["drEd", "drDgEd", "drGdEd"];
  var A_KEY = "drAcct", A_SYNC = "drAcctSync", A_DIRTY = "drAcctDirty", A_RELOAD = "drAcctRl";
  var applying = false, pushTimer = 0, busy = null;

  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  function s(k, v) { try { rawSet.call(localStorage, k, v); } catch (e) {} }
  function rm(k) { try { rawRemove.call(localStorage, k); } catch (e) {} }
  function acct() { try { return JSON.parse(g(A_KEY) || "null"); } catch (e) { return null; } }
  function setAcct(a) { if (a) s(A_KEY, JSON.stringify(a)); else rm(A_KEY); }

  /* কাস্টমাইজের কী বদলালেই "বদল আছে" চিহ্ন + দেরিতে পাঠানো */
  Storage.prototype.setItem = function (k) {
    var r = rawSet.apply(this, arguments);
    if (this === localStorage && !applying && KEYS.indexOf(k) >= 0) changed();
    return r;
  };
  Storage.prototype.removeItem = function (k) {
    var r = rawRemove.apply(this, arguments);
    if (this === localStorage && !applying && KEYS.indexOf(k) >= 0) changed();
    return r;
  };
  function changed() {
    s(A_DIRTY, "1");
    if (!acct()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { push().catch(function () {}); }, 2500);
  }

  function snap() { var o = {}; KEYS.forEach(function (k) { o[k] = g(k) || ""; }); return o; }
  function isEmptyVal(v) { return !v || v === "{}" || v === "null"; }
  function localEmpty() { var o = snap(); return KEYS.every(function (k) { return isEmptyVal(o[k]); }); }
  function sameVals(a, b) { return KEYS.every(function (k) { return (isEmptyVal(a[k]) && isEmptyVal(b[k])) || a[k] === b[k]; }); }

  /* ── Firebase Auth (REST) ── */
  var ERR = {
    EMAIL_EXISTS: "এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন।",
    EMAIL_NOT_FOUND: "এই ইমেইলে কোনো অ্যাকাউন্ট নেই।",
    INVALID_PASSWORD: "ইমেইল বা পাসওয়ার্ড ঠিক নয়।",
    INVALID_LOGIN_CREDENTIALS: "ইমেইল বা পাসওয়ার্ড ঠিক নয়।",
    INVALID_EMAIL: "ইমেইলটি সঠিক নয়।",
    MISSING_PASSWORD: "পাসওয়ার্ড লিখুন।",
    USER_DISABLED: "এই অ্যাকাউন্ট বন্ধ করা আছে।",
    TOO_MANY_ATTEMPTS_TRY_LATER: "অনেকবার চেষ্টা হয়েছে। একটু পরে আবার চেষ্টা করুন।",
    OPERATION_NOT_ALLOWED: "ইমেইল/পাসওয়ার্ড লগইন এখনো চালু নেই (Firebase কনসোলে Authentication → Sign-in method-এ চালু করতে হবে)।",
    CONFIGURATION_NOT_FOUND: "Firebase Authentication চালু করা হয়নি (কনসোলে Authentication → Get started)।",
    PASSWORD_LOGIN_DISABLED: "ইমেইল/পাসওয়ার্ড লগইন বন্ধ আছে।"
  };
  function errMsg(code, fallback) {
    code = String(code || "");
    var k = code.split(" ")[0].split(":")[0];
    if (/^WEAK_PASSWORD/.test(code)) return "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।";
    return ERR[k] || fallback || ("ত্রুটি: " + code);
  }
  function jfetch(url, opt) {
    return fetch(url, opt).then(function (r) {
      return r.text().then(function (t) {
        var j = {}; try { j = t ? JSON.parse(t) : {}; } catch (e) {}
        if (!r.ok) { var e = new Error((j.error && (j.error.message || j.error.status)) || ("HTTP " + r.status)); e.status = r.status; e.code = j.error && j.error.message; throw e; }
        return j;
      });
    }, function () { var e = new Error("নেট নেই"); e.offline = true; throw e; });
  }
  function idt(ep, body) {
    return jfetch("https://identitytoolkit.googleapis.com/v1/accounts:" + ep + "?key=" + CFG.apiKey,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  }
  function store(j) {
    var a = { uid: j.localId, email: j.email, it: j.idToken, rt: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 };
    setAcct(a); return a;
  }
  function token() {
    var a = acct(); if (!a) return Promise.reject(new Error("লগইন নেই"));
    if (a.exp - 60000 > Date.now()) return Promise.resolve(a);
    return jfetch("https://securetoken.googleapis.com/v1/token?key=" + CFG.apiKey, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(a.rt)
    }).then(function (j) {
      a.it = j.id_token; a.rt = j.refresh_token || a.rt; a.exp = Date.now() + (+j.expires_in || 3600) * 1000; setAcct(a); return a;
    }, function (e) {
      if (!e.offline && /TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN/.test(e.code || "")) { setAcct(null); paintBtn(); }
      throw e;
    });
  }

  /* ── Firestore (REST) ── */
  function docUrl(uid) {
    return "https://firestore.googleapis.com/v1/projects/" + CFG.projectId + "/databases/(default)/documents/users/" + encodeURIComponent(uid) + "/data/custom";
  }
  function getRemote() {
    return token().then(function (a) {
      return jfetch(docUrl(a.uid), { headers: { Authorization: "Bearer " + a.it } }).then(function (j) {
        var f = j.fields || {}, v = {};
        KEYS.forEach(function (k) { v[k] = (f[k] && f[k].stringValue) || ""; });
        return { vals: v, updatedAt: +((f.updatedAt && f.updatedAt.integerValue) || 0) };
      }, function (e) { if (e.status === 404) return null; throw e; });
    });
  }
  function putRemote(vals) {
    var stamp = Date.now();
    return token().then(function (a) {
      var f = { updatedAt: { integerValue: String(stamp) }, device: { stringValue: (navigator.userAgent || "").slice(0, 120) } };
      KEYS.forEach(function (k) { f[k] = { stringValue: vals[k] || "" }; });
      var size = JSON.stringify(f).length;
      if (size > 900000) throw new Error("কাস্টমাইজ ডেটা ক্লাউডের সীমা (১ MB) ছাড়িয়েছে");
      return jfetch(docUrl(a.uid), { method: "PATCH", headers: { Authorization: "Bearer " + a.it, "Content-Type": "application/json" }, body: JSON.stringify({ fields: f }) });
    }).then(function () { s(A_SYNC, String(stamp)); rm(A_DIRTY); return stamp; });
  }
  function push() { return putRemote(snap()).then(function (t) { paintBtn(); return t; }); }
  function applyRemote(vals) {
    applying = true;
    try {
      KEYS.forEach(function (k) { if (isEmptyVal(vals[k])) rm(k); else s(k, vals[k]); });
      s("drEdV", Date.now().toString(36)); /* অডিও-ক্যাশের পরিচয় বদলায় → নতুন করে তৈরি */
    } finally { applying = false; }
  }
  function isObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
  function dm(a, b) { /* b জেতে; অবজেক্ট ভিতরে ভিতরে মেলে */
    if (b === undefined) return a; if (a === undefined) return b;
    if (isObj(a) && isObj(b)) { var o = {}; Object.keys(a).forEach(function (k) { o[k] = a[k]; }); Object.keys(b).forEach(function (k) { o[k] = dm(a[k], b[k]); }); return o; }
    return b;
  }
  function mergeVals(remote, local) {
    var o = {};
    KEYS.forEach(function (k) {
      var a = isEmptyVal(remote[k]) ? null : remote[k], b = isEmptyVal(local[k]) ? null : local[k];
      if (!a) { o[k] = b || ""; return; } if (!b) { o[k] = a; return; }
      try { o[k] = JSON.stringify(dm(JSON.parse(a), JSON.parse(b))); } catch (e) { o[k] = b; }
    });
    return o;
  }
  function reloadOnce() { try { sessionStorage.setItem(A_RELOAD, String(Date.now())); } catch (e) {} location.reload(); }

  /* লগইনের পর: ক্লাউড আর ফোনের ডেটা মেলানো */
  function afterLogin() {
    return getRemote().then(function (r) {
      var lv = snap();
      if (!r || KEYS.every(function (k) { return isEmptyVal(r.vals[k]); })) {
        if (localEmpty()) { s(A_SYNC, String(r ? r.updatedAt : 0)); return { msg: "লগইন হয়েছে। ক্লাউডে এখনো কোনো ডেটা নেই; কাস্টমাইজ করলে নিজে থেকে জমা হবে।" }; }
        return push().then(function () { return { msg: "লগইন হয়েছে। এই ফোনের কাস্টমাইজ ক্লাউডে জমা হয়েছে।" }; });
      }
      if (localEmpty()) { applyRemote(r.vals); s(A_SYNC, String(r.updatedAt)); rm(A_DIRTY); return { reload: true, msg: "ক্লাউড থেকে আপনার কাস্টমাইজ ফিরে এসেছে।" }; }
      if (sameVals(r.vals, lv)) { s(A_SYNC, String(r.updatedAt)); rm(A_DIRTY); return { msg: "লগইন হয়েছে। ডেটা আগে থেকেই মেলানো।" }; }
      return { choose: r };
    });
  }
  /* অ্যাপ চালুর সময়: নতুন ক্লাউড-ডেটা থাকলে নামানো, ফোনে বদল থাকলে পাঠানো */
  function startup() {
    if (!acct()) return;
    getRemote().then(function (r) {
      var dirty = g(A_DIRTY) === "1", last = +(g(A_SYNC) || 0);
      if (!r) { if (!localEmpty()) return push(); return; }
      if (dirty) return push();
      if (r.updatedAt > last) {
        if (sameVals(r.vals, snap())) { s(A_SYNC, String(r.updatedAt)); return; }
        var rl = 0; try { rl = +sessionStorage.getItem(A_RELOAD) || 0; } catch (e) {}
        applyRemote(r.vals); s(A_SYNC, String(r.updatedAt));
        if (Date.now() - rl > 30000) reloadOnce();
      }
    }).catch(function () {});
  }

  /* ── ইন্টারফেস ── */
  var css = ".dr-acct-nav{display:flex;align-items:center;gap:13px;margin:2px 10px;padding:9px 10px;border-radius:14px;color:var(--text-main);font-size:15.5px;font-weight:600;position:relative;background:none;border:0;width:calc(100% - 20px);text-align:right;font-family:inherit;cursor:pointer}" +
    ".dr-acct-nav i{flex:none;width:38px;height:38px;border-radius:12px;background:var(--primary-light);color:var(--primary);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:17px;border:1px solid var(--border-light)}" +
    ".dr-acct-nav .nv{display:flex;flex-direction:column;flex:1;min-width:0;text-align:left}.dr-acct-nav small{font-weight:400;color:var(--text-muted);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".dr-acct-nav:active{background:var(--primary-light)}" +
    "#drAcctM{position:fixed;inset:0;z-index:99990;background:rgba(3,20,15,.6);display:flex;align-items:center;justify-content:center;padding:16px;-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}" +
    "#drAcctM .am{width:min(100%,380px);max-height:92vh;overflow:auto;background:var(--card-bg);color:var(--text-main);border:1px solid var(--border);border-radius:18px;box-shadow:var(--shadow-pop);padding:18px 18px 16px;font-family:var(--font-main);position:relative}" +
    "#drAcctM h3{margin:0 0 4px;font-size:19px;color:var(--primary)}#drAcctM p{margin:6px 0;font-size:14px;color:var(--text-sub);line-height:1.6}" +
    "#drAcctM .tabs{display:flex;gap:6px;margin:10px 0 12px}#drAcctM .tabs button{flex:1;padding:9px;border-radius:12px;border:1px solid var(--border);background:var(--bg);color:var(--text-sub);font:inherit;font-weight:700;cursor:pointer}#drAcctM .tabs button.on{background:var(--primary);border-color:var(--primary);color:#fff}" +
    "#drAcctM .pww{position:relative}#drAcctM .pww input{padding-right:46px}#drAcctM .pww .eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:38px;height:38px;border:0;background:none;font-size:19px;cursor:pointer;padding:0;color:var(--text-muted)}" +
    "#drAcctM input{width:100%;margin:5px 0;padding:11px 12px;border-radius:12px;border:1px solid var(--border);background:var(--bg);color:var(--text-main);font:inherit;font-size:16px;direction:ltr;text-align:left}" +
    "#drAcctM .pb{width:100%;margin-top:10px;padding:12px;border-radius:12px;border:0;background:var(--primary);color:#fff;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer}#drAcctM .pb.sec{background:var(--primary-light);color:var(--primary);border:1px solid var(--border)}#drAcctM .pb.dg{background:var(--danger-light);color:var(--danger);border:1px solid var(--border)}#drAcctM .pb:disabled{opacity:.6}" +
    "#drAcctM .lk{background:none;border:0;color:var(--info);font:inherit;font-size:13.5px;margin-top:8px;cursor:pointer;padding:4px 0}" +
    "#drAcctM .er{margin:8px 0 0;padding:9px 11px;border-radius:10px;background:var(--danger-light);color:var(--danger);font-size:13.5px;line-height:1.55}#drAcctM .ok{margin:8px 0 0;padding:9px 11px;border-radius:10px;background:var(--primary-light);color:var(--primary-dark);font-size:13.5px;line-height:1.55}" +
    "#drAcctM .x{position:absolute;top:8px;right:10px;border:0;background:none;font-size:20px;color:var(--text-muted);cursor:pointer}#drAcctM .nt{font-size:12.5px;color:var(--text-muted);margin-top:10px;line-height:1.55}";
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e; }
  function fmt(t) { try { return new Date(+t).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return ""; } }

  function paintBtn() {
    var b = document.getElementById("drAcctBtn"); if (!b) return;
    var a = acct(), sm = b.querySelector("small");
    sm.textContent = a ? a.email : "লগইন করলে কাস্টমাইজ ক্লাউডে জমা থাকে";
    b.querySelector("b").textContent = a ? "আমার অ্যাকাউন্ট" : "অ্যাকাউন্ট / লগইন";
  }
  function closeM() { var m = document.getElementById("drAcctM"); if (m) m.remove(); }
  function openM(view) {
    closeM();
    var m = el("div"); m.id = "drAcctM";
    var box = el("div", "am"); m.appendChild(box);
    m.addEventListener("click", function (e) { if (e.target === m) closeM(); });
    var x = el("button", "x", "✕"); x.type = "button"; x.onclick = closeM; box.appendChild(x);
    document.body.appendChild(m);
    if (view === "choose") return;
    render(box, acct() ? "in" : "login");
  }
  function msgBox(box, cls, text) {
    var o = box.querySelector(".msgs"); if (!o) { o = el("div", "msgs"); box.appendChild(o); }
    o.textContent = ""; if (text) o.appendChild(el("div", cls, text));
  }
  function clear(box) { var x = box.querySelector(".x"); box.textContent = ""; box.appendChild(x); }

  function render(box, view) {
    clear(box);
    var a = acct();
    if (a && view !== "in" && view !== "choose") view = "in";
    if (view === "in") return renderIn(box, a);
    var signup = view === "signup";
    box.appendChild(el("h3", "", "অ্যাকাউন্ট"));
    box.appendChild(el("p", "", "লগইন করলে ✂ কাস্টমাইজের বদল (মার্ক, বাদ দেওয়া ও যোগ করা আয়াত) ক্লাউডে জমা থাকে। নতুন ফোনে বা অ্যাপ মুছে আবার ইনস্টল করে লগইন করলেই ফিরে আসে।"));
    var tabs = el("div", "tabs"), t1 = el("button", signup ? "" : "on", "লগইন"), t2 = el("button", signup ? "on" : "", "নতুন অ্যাকাউন্ট");
    t1.type = t2.type = "button"; t1.onclick = function () { render(box, "login"); }; t2.onclick = function () { render(box, "signup"); };
    tabs.appendChild(t1); tabs.appendChild(t2); box.appendChild(tabs);
    var em = el("input"); em.type = "email"; em.placeholder = "ইমেইল"; em.autocomplete = "email"; em.setAttribute("inputmode", "email");
    var pw = el("input"); pw.type = "password"; pw.placeholder = "পাসওয়ার্ড" + (signup ? " (কমপক্ষে ৮ অক্ষর)" : ""); pw.autocomplete = signup ? "new-password" : "current-password";
    var pww = el("div", "pww"), eye = el("button", "eye", "👁"); eye.type = "button"; eye.setAttribute("aria-label", "পাসওয়ার্ড দেখান");
    eye.onclick = function () { var sh = pw.type === "password"; pw.type = sh ? "text" : "password"; eye.textContent = sh ? "🙈" : "👁"; eye.setAttribute("aria-label", sh ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"); };
    pww.appendChild(pw); pww.appendChild(eye);
    box.appendChild(em); box.appendChild(pww);
    var pw2 = null;
    var go = el("button", "pb", signup ? "অ্যাকাউন্ট খুলুন" : "লগইন করুন"); go.type = "button"; box.appendChild(go);
    if (!signup) {
      var fg = el("button", "lk", "পাসওয়ার্ড ভুলে গেছেন?"); fg.type = "button";
      fg.onclick = function () {
        var e = em.value.trim(); if (!e) { msgBox(box, "er", "আগে ইমেইলটি লিখুন।"); return; }
        idt("sendOobCode", { requestType: "PASSWORD_RESET", email: e }).then(function () { msgBox(box, "ok", "পাসওয়ার্ড বদলের লিংক " + e + " ঠিকানায় পাঠানো হয়েছে (স্প্যাম ফোল্ডারও দেখুন)।"); },
          function (er) { msgBox(box, "er", er.offline ? "নেট নেই।" : errMsg(er.code)); });
      }; box.appendChild(fg);
    }
    box.appendChild(el("div", "msgs"));
    box.appendChild(el("div", "nt", "ইমেইল লগইন Google-এর Firebase দিয়ে চলে। পাসওয়ার্ড আপনার ফোনে জমা হয় না; শুধু লগইন-টোকেন থাকে।"));
    function submit() {
      var e = em.value.trim(), p = pw.value;
      if (!e || !p) { msgBox(box, "er", "ইমেইল ও পাসওয়ার্ড দুটোই লিখুন।"); return; }
      if (signup && p.length < 8) { msgBox(box, "er", "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।"); return; }
      go.disabled = true; msgBox(box, "ok", "অপেক্ষা করুন…");
      idt(signup ? "signUp" : "signInWithPassword", { email: e, password: p, returnSecureToken: true }).then(function (j) {
        store(j); paintBtn(); return afterLogin();
      }).then(function (r) { go.disabled = false; done(box, r); }, function (er) {
        go.disabled = false;
        msgBox(box, "er", er.offline ? "নেট নেই। নেট চালু করে আবার চেষ্টা করুন।" : errMsg(er.code, er.message));
      });
    }
    go.onclick = submit;
    [em, pw, pw2].forEach(function (i) { if (i) i.addEventListener("keydown", function (ev) { if (ev.key === "Enter") submit(); }); });
  }
  function done(box, r) {
    if (r && r.choose) return renderChoose(box, r.choose);
    if (r && r.reload) { clear(box); box.appendChild(el("h3", "", "✓ হয়েছে")); box.appendChild(el("p", "", r.msg + " অ্যাপ নতুন করে খুলছে…")); setTimeout(reloadOnce, 900); return; }
    render(box, "in"); msgBox(box, "ok", (r && r.msg) || "হয়েছে।");
  }
  function renderChoose(box, r) {
    clear(box);
    box.appendChild(el("h3", "", "ডেটা মেলাতে হবে"));
    box.appendChild(el("p", "", "এই ফোনেও কাস্টমাইজ আছে, ক্লাউডেও আলাদা কাস্টমাইজ আছে (ক্লাউডে শেষ বদল: " + fmt(r.updatedAt) + ")। কোনটা রাখবেন?"));
    function btn(label, cls, fn) { var b = el("button", "pb " + cls, label); b.type = "button"; b.onclick = function () { b.disabled = true; fn().then(function (res) { done(box, res); }, function (er) { b.disabled = false; msgBox(box, "er", er.offline ? "নেট নেই।" : (er.message || "ত্রুটি")); }); }; box.appendChild(b); }
    btn("দুটো মিলিয়ে নিন (প্রস্তাবিত)", "", function () {
      var m = mergeVals(r.vals, snap()); applying = true; try { KEYS.forEach(function (k) { if (isEmptyVal(m[k])) rm(k); else s(k, m[k]); }); s("drEdV", Date.now().toString(36)); } finally { applying = false; }
      return push().then(function () { return { reload: true, msg: "দুটো মিলিয়ে ক্লাউডে জমা হয়েছে।" }; });
    });
    btn("ক্লাউডেরটা নিন (এই ফোনের বদল মুছে যাবে)", "sec", function () {
      applyRemote(r.vals); s(A_SYNC, String(r.updatedAt)); rm(A_DIRTY); return Promise.resolve({ reload: true, msg: "ক্লাউডের কাস্টমাইজ বসেছে।" });
    });
    btn("এই ফোনেরটা রাখুন (ক্লাউডের ডেটা বদলে যাবে)", "dg", function () { return push().then(function () { return { msg: "এই ফোনের কাস্টমাইজ ক্লাউডে জমা হয়েছে।" }; }); });
    box.appendChild(el("div", "msgs"));
  }
  function renderIn(box, a) {
    box.appendChild(el("h3", "", "আমার অ্যাকাউন্ট"));
    box.appendChild(el("p", "", a.email));
    var last = +(g(A_SYNC) || 0), dirty = g(A_DIRTY) === "1";
    box.appendChild(el("p", "", dirty ? "⏳ এই ফোনের কিছু বদল এখনো ক্লাউডে যায়নি (নেট এলে নিজে যাবে)।" : (last ? "✓ ক্লাউডের সাথে মেলানো (" + fmt(last) + ")" : "ক্লাউডের সাথে এখনো মেলানো হয়নি।")));
    var sy = el("button", "pb", "এখনই সিঙ্ক করুন"); sy.type = "button";
    sy.onclick = function () {
      sy.disabled = true; msgBox(box, "ok", "সিঙ্ক চলছে…");
      (g(A_DIRTY) === "1" ? push().then(function () { return "এই ফোনের বদল ক্লাউডে জমা হয়েছে।"; }) :
        getRemote().then(function (r) {
          if (!r) return localEmpty() ? "ক্লাউডে কোনো ডেটা নেই।" : push().then(function () { return "ক্লাউডে জমা হয়েছে।"; });
          if (sameVals(r.vals, snap())) { s(A_SYNC, String(r.updatedAt)); return "সব মেলানো আছে।"; }
          applyRemote(r.vals); s(A_SYNC, String(r.updatedAt)); setTimeout(reloadOnce, 800); return "ক্লাউডের নতুন ডেটা এসেছে; অ্যাপ নতুন করে খুলছে…";
        })).then(function (t) { sy.disabled = false; msgBox(box, "ok", t); }, function (er) { sy.disabled = false; msgBox(box, "er", er.offline ? "নেট নেই।" : (er.message || "ত্রুটি")); });
    };
    box.appendChild(sy);
    var lo = el("button", "pb sec", "লগআউট"); lo.type = "button";
    lo.onclick = function () {
      if (!confirm("লগআউট করবেন? এই ফোনের কাস্টমাইজ ফোনেই থাকবে, শুধু ক্লাউডের সাথে সিঙ্ক বন্ধ হবে।")) return;
      lo.disabled = true;
      (g(A_DIRTY) === "1" ? push().catch(function () {}) : Promise.resolve()).then(function () { setAcct(null); rm(A_SYNC); paintBtn(); render(box, "login"); });
    };
    box.appendChild(lo);
    box.appendChild(el("div", "msgs"));
    box.appendChild(el("div", "nt", "সিঙ্ক হয় শুধু ✂ কাস্টমাইজের বদল। Daily Note এখনো শুধু এই ফোনেই থাকে।"));
  }

  function init() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var side = document.getElementById("drSide");
    if (side && !document.getElementById("drAcctBtn")) {
      var b = el("button", "dr-acct-nav"); b.id = "drAcctBtn"; b.type = "button";
      b.innerHTML = "<i>👤</i><span class=\"nv\"><b></b><small></small></span>";
      var off = document.getElementById("drOff");
      if (off && off.nextSibling) side.insertBefore(b, off.nextSibling); else side.appendChild(b);
      b.onclick = function () { var c = document.getElementById("drClose"); if (c) c.click(); openM(); };
      paintBtn();
    }
    window.addEventListener("online", function () { if (acct() && g(A_DIRTY) === "1") push().catch(function () {}); });
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && acct() && g(A_DIRTY) === "1") push().catch(function () {}); });
    startup();
  }
  window.DRACCT = { open: openM, push: push };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
