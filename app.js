/* Tramplin IT Akademiyasi — landing sahifa skripti */
(function () {
  "use strict";

  var CFG = window.TRAMPLIN_CONFIG || {};
  var DICT = window.TRAMPLIN_I18N || {};
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LANGS = ["uz", "ru"];
  var lang = "uz";

  function safe(fn) { try { return fn(); } catch (e) { return null; } }

  /* ================= i18n ================= */
  var nodes = Array.prototype.slice.call(document.querySelectorAll("[data-i18n]"));
  DICT.uz = DICT.uz || {};
  nodes.forEach(function (el) {
    var k = el.getAttribute("data-i18n");
    if (!(k in DICT.uz)) DICT.uz[k] = el.innerHTML;
  });
  function t(key) {
    var d = DICT[lang] || {};
    if (key in d) return d[key];
    return (DICT.uz && DICT.uz[key]) || "";
  }
  var termDone = null;
  function applyLang(next, save) {
    if (LANGS.indexOf(next) < 0) next = "uz";
    lang = next;
    document.documentElement.lang = next;
    nodes.forEach(function (el) {
      var v = t(el.getAttribute("data-i18n"));
      if (v && el.innerHTML !== v) el.innerHTML = v;
    });
    document.title = t("meta.title");
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", t("meta.desc"));
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === next));
    });
    if (save) safe(function () { localStorage.setItem("tr_lang", next); });
    if (termDone) termDone.textContent = t("term.done");
  }
  function initLang() {
    var q = new URLSearchParams(location.search).get("lang");
    var stored = safe(function () { return localStorage.getItem("tr_lang"); });
    var start = q || stored || "uz";
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function () { applyLang(b.getAttribute("data-lang"), true); });
    });
    if (start !== "uz") applyLang(start, false);
  }

  /* ================= terminal ================= */
  function initTerminal() {
    var pre = document.getElementById("term");
    if (!pre) return;
    var lines = [
      { cmd: "nmap -sV 10.10.14.0/24" },
      { out: "PORT     STATE SERVICE", cls: "dim" },
      { out: "22/tcp   open  ssh" },
      { out: "80/tcp   open  http" },
      { out: "3306/tcp open  mysql" },
      { out: "" },
      { cmd: "sqlmap -u http://10.10.14.7/login --batch" },
      { out: "[!] parametr 'user' zaif: SQL injection", cls: "hit" },
      { out: "" },
      { cmd: "whoami" },
      { out: "root" },
      { done: true }
    ];
    pre.textContent = "";
    function line(cls) { var d = document.createElement("div"); if (cls) d.className = cls; pre.appendChild(d); return d; }
    function render(l) {
      var d = line(l.cls || (l.done ? "ok" : ""));
      if (l.cmd != null) {
        var b = document.createElement("b"); b.textContent = "$ "; d.appendChild(b);
        d.appendChild(document.createTextNode(l.cmd));
      } else if (l.done) { termDone = d; d.textContent = t("term.done"); }
      else d.textContent = l.out || " ";
    }
    if (REDUCED) { lines.forEach(render); return; }
    var i = 0;
    function next() {
      if (i >= lines.length) { var c = document.createElement("span"); c.className = "cursor"; pre.appendChild(c); return; }
      var l = lines[i++];
      if (l.cmd != null) {
        var d = line("");
        var b = document.createElement("b"); b.textContent = "$ "; d.appendChild(b);
        var txt = document.createTextNode(""); d.appendChild(txt);
        var j = 0;
        (function type() {
          if (j < l.cmd.length) { txt.data += l.cmd[j++]; setTimeout(type, 38); }
          else setTimeout(next, 320);
        })();
      } else { render(l); setTimeout(next, l.done ? 0 : 110); }
    }
    setTimeout(next, 400);
  }

  /* ================= cookies & attribution ================= */
  var ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
                   "fbclid", "gclid", "gbraid", "wbraid", "ttclid", "yclid"];
  function setCookie(name, value, days) {
    var d = new Date(); d.setTime(d.getTime() + days * 864e5);
    document.cookie = name + "=" + encodeURIComponent(value) + "; expires=" + d.toUTCString() + "; path=/; SameSite=Lax";
  }
  function getCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name.replace(/[.$?*|{}()[\]\\/+^]/g, "\\$&") + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : "";
  }
  function readJSONCookie(name) { try { return JSON.parse(getCookie(name) || "{}"); } catch (e) { return {}; } }

  // UTM bo'lmasa, qayerdan kelganini referrer bo'yicha aniqlaymiz
  function sourceFromReferrer(ref) {
    if (!ref) return { utm_source: "direct", utm_medium: "none" };
    var host = "";
    try { host = new URL(ref).hostname.replace(/^www\./, ""); } catch (e) { return {}; }
    if (host === location.hostname) return null; // ichki o'tish
    var map = [
      [/instagram\.com$/, "instagram", "social"],
      [/(facebook\.com|fb\.com|fb\.me)$/, "facebook", "social"],
      [/(t\.me|telegram\.org|telegram\.me)$/, "telegram", "social"],
      [/tiktok\.com$/, "tiktok", "social"],
      [/youtube\.com$|youtu\.be$/, "youtube", "social"],
      [/(google\.[a-z.]+)$/, "google", "organic"],
      [/(yandex\.[a-z.]+|ya\.ru)$/, "yandex", "organic"],
      [/bing\.com$/, "bing", "organic"],
      [/(linkedin\.com|lnkd\.in)$/, "linkedin", "social"],
      [/(vk\.com|ok\.ru)$/, host, "social"]
    ];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(host)) return { utm_source: map[i][1], utm_medium: map[i][2] };
    return { utm_source: host, utm_medium: "referral" };
  }

  function captureAttribution() {
    var params = new URLSearchParams(location.search);
    var found = {}, any = false;
    ATTR_KEYS.forEach(function (k) { var v = params.get(k); if (v) { found[k] = v.slice(0, 200); any = true; } });
    if (!any) {
      var guess = sourceFromReferrer(document.referrer);
      if (guess === null) return; // ichki sahifadan o'tish — o'zgartirmaymiz
      if (guess.utm_source === "direct" && getCookie("tr_last")) return; // to'g'ridan kirish oldingi manbani o'chirmasin
      found = guess;
      if (guess.utm_source === "instagram" && params.get("igshid")) found.utm_medium = "social";
    }
    found.landing = location.href.slice(0, 500);
    if (document.referrer) found.referrer = document.referrer.slice(0, 300);
    found.ts = new Date().toISOString();
    setCookie("tr_last", JSON.stringify(found), 30);
    if (!getCookie("tr_first")) setCookie("tr_first", JSON.stringify(found), 90);
    if (found.fbclid && !getCookie("_fbc")) setCookie("_fbc", "fb.1." + Date.now() + "." + found.fbclid, 90);
  }

  /* ================= analitika ================= */
  function loadScript(src) { var s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }

  function initMetaPixel() {
    if (!CFG.metaPixelId) return;
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    /* eslint-enable */
    window.fbq("init", CFG.metaPixelId);
    window.fbq("track", "PageView");
  }
  function initGtag() {
    var ids = [CFG.ga4Id, CFG.googleAdsId].filter(Boolean);
    if (!ids.length) return;
    loadScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ids[0]));
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    ids.forEach(function (id) { window.gtag("config", id); });
  }
  function initTikTok() {
    if (!CFG.tiktokPixelId) return;
    /* eslint-disable */
    !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"]; ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } }; for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]); ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e }; ttq.load = function (e, n) { var r = "https://analytics.tiktok.com/i18n/pixel/events.js"; ttq._i = ttq._i || {}, ttq._i[e] = [], ttq._i[e]._u = r, ttq._t = ttq._t || {}, ttq._t[e] = +new Date, ttq._o = ttq._o || {}, ttq._o[e] = n || {}; var o = d.createElement("script"); o.type = "text/javascript", o.async = !0, o.src = r + "?sdkid=" + e + "&lib=" + t; var a = d.getElementsByTagName("script")[0]; a.parentNode.insertBefore(o, a) }; ttq.load(CFG.tiktokPixelId); ttq.page() }(window, document, "ttq");
    /* eslint-enable */
  }
  function initYandex() {
    if (!CFG.yandexMetrikaId) return;
    var id = Number(CFG.yandexMetrikaId);
    /* eslint-disable */
    (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments) }; m[i].l = 1 * new Date(); k = e.createElement(t), a = e.getElementsByTagName(t)[0], k.async = 1, k.src = r, a.parentNode.insertBefore(k, a) })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
    /* eslint-enable */
    window.ym(id, "init", { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }

  // Bitta hodisa — barcha platformalarga
  function track(name, params, eventId) {
    params = params || {};
    var ymId = Number(CFG.yandexMetrikaId);
    safe(function () {
      if (name === "Lead") {
        if (window.fbq) window.fbq("track", "Lead", params, { eventID: eventId });
        if (window.gtag && CFG.ga4Id) window.gtag("event", "generate_lead", params);
        if (window.gtag && CFG.googleAdsId && CFG.googleAdsLeadLabel) window.gtag("event", "conversion", { send_to: CFG.googleAdsId + "/" + CFG.googleAdsLeadLabel, transaction_id: eventId });
        if (window.ttq) window.ttq.track("SubmitForm", { content_name: params.content_name }, { event_id: eventId });
        if (window.ym && ymId) window.ym(ymId, "reachGoal", "lead", params);
      } else if (name === "Contact") {
        if (window.fbq) window.fbq("track", "Contact", params);
        if (window.gtag && CFG.ga4Id) window.gtag("event", "contact", params);
        if (window.ttq) window.ttq.track("Contact", params);
        if (window.ym && ymId) window.ym(ymId, "reachGoal", "contact", params);
      } else if (name === "ViewContent") {
        if (window.fbq) window.fbq("track", "ViewContent", params);
        if (window.gtag && CFG.ga4Id) window.gtag("event", "view_price", params);
        if (window.ttq) window.ttq.track("ViewContent", params);
        if (window.ym && ymId) window.ym(ymId, "reachGoal", "view_price");
      } else {
        if (window.gtag && CFG.ga4Id) window.gtag("event", name, params);
        if (window.ym && ymId) window.ym(ymId, "reachGoal", name);
      }
    });
  }

  function initEventTracking() {
    // Narx bo'limini ko'rish
    var price = document.getElementById("narx");
    if (price && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { track("ViewContent", { content_name: "Narx" }); io.disconnect(); } });
      }, { threshold: 0.4 });
      io.observe(price);
    }
    // Telefon, Telegram, Instagram bosish
    document.addEventListener("click", function (e) {
      var a = e.target.closest("[data-track]");
      if (a) track("Contact", { method: a.getAttribute("data-track") });
    });
    // Skroll chuqurligi
    var sent = {};
    window.addEventListener("scroll", function () {
      var h = document.documentElement;
      var pct = (h.scrollTop + window.innerHeight) / h.scrollHeight * 100;
      [50, 90].forEach(function (m) { if (pct >= m && !sent[m]) { sent[m] = true; track("scroll_" + m, {}); } });
    }, { passive: true });
  }

  /* ================= UI ================= */
  function initMenu() {
    var btn = document.querySelector(".burger"), menu = document.getElementById("menu");
    if (!btn || !menu) return;
    function close() { menu.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); }
    btn.addEventListener("click", function () {
      var open = !menu.classList.contains("is-open");
      menu.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }
  function initStickyCta() {
    var cta = document.querySelector(".sticky-cta"), form = document.getElementById("royxat"), hero = document.getElementById("top");
    if (!cta || !form || !hero || !("IntersectionObserver" in window)) return;
    var inForm = false, inHero = true;
    function upd() { cta.classList.toggle("is-hidden", inForm || inHero); }
    new IntersectionObserver(function (es) { es.forEach(function (e) { inForm = e.isIntersecting; upd(); }); }, { threshold: 0.1 }).observe(form);
    new IntersectionObserver(function (es) { es.forEach(function (e) { inHero = e.isIntersecting; upd(); }); }, { threshold: 0.3 }).observe(hero);
    upd();
  }
  function initFormatButtons() {
    var select = document.getElementById("f-format");
    document.querySelectorAll("[data-format]").forEach(function (a) {
      a.addEventListener("click", function () { if (select) select.value = a.getAttribute("data-format"); });
    });
  }
  function initCookieBanner() {
    var box = document.getElementById("cookie"), ok = document.getElementById("cookie-ok");
    if (!box || !ok) return;
    if (safe(function () { return localStorage.getItem("tr_cookie_ok"); })) return;
    // Birinchi ekranda formani to'smasligi uchun foydalanuvchi pastga tushgandan keyin chiqadi
    function show() { if (window.scrollY > 400) { box.hidden = false; window.removeEventListener("scroll", show); } }
    window.addEventListener("scroll", show, { passive: true }); show();
    ok.addEventListener("click", function () { safe(function () { localStorage.setItem("tr_cookie_ok", "1"); }); box.hidden = true; });
  }
  function initReveal() {
    if (REDUCED || !("IntersectionObserver" in window)) return;
    var items = document.querySelectorAll("[data-reveal]");
    var vh = window.innerHeight;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh) return;
      el.classList.add("reveal");
      var idx = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(idx, 5) * 70 + "ms";
      io.observe(el);
    });
  }

  /* ================= dastur tablari ================= */
  function initTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".mod-tab"));
    if (!tabs.length) return;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute("aria-controls"));
        if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t, false); });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  }

  /* ================= forma ================= */
  function phoneDigits(v) {
    var d = String(v || "").replace(/\D/g, "");
    if (d.indexOf("998") === 0) d = d.slice(3);
    return d.slice(0, 9);
  }
  function formatPhone(d) {
    var out = "+998";
    if (d.length) out += " " + d.slice(0, 2);
    if (d.length > 2) out += " " + d.slice(2, 5);
    if (d.length > 5) out += " " + d.slice(5, 7);
    if (d.length > 7) out += " " + d.slice(7, 9);
    return out;
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "ev-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  function initForm() {
    var form = document.getElementById("lead-form");
    if (!form) return;
    var name = document.getElementById("f-name"), phone = document.getElementById("f-phone");
    var format = document.getElementById("f-format"), website = document.getElementById("f-website");
    var errName = document.getElementById("err-name"), errPhone = document.getElementById("err-phone");
    var formError = document.getElementById("form-error"), thanks = document.getElementById("thanks");
    var submit = form.querySelector("button[type=submit]");
    var busy = false, started = false;

    form.addEventListener("focusin", function () { if (!started) { started = true; track("form_start", {}); } });
    phone.addEventListener("focus", function () { if (!phone.value) phone.value = "+998 "; });
    phone.addEventListener("blur", function () { if (phoneDigits(phone.value).length === 0) phone.value = ""; });
    phone.addEventListener("input", function () {
      phone.value = formatPhone(phoneDigits(phone.value));
      if (!errPhone.hidden && phoneDigits(phone.value).length === 9) setInvalid(phone, errPhone, false);
    });
    name.addEventListener("input", function () {
      if (!errName.hidden && name.value.trim().length >= 2) setInvalid(name, errName, false);
    });
    function setInvalid(input, errEl, bad) {
      input.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad) input.setAttribute("aria-describedby", errEl.id); else input.removeAttribute("aria-describedby");
      errEl.hidden = !bad;
    }
    function showError(msg) { formError.textContent = msg; formError.hidden = false; if (window.trToast) window.trToast(msg, "err"); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      formError.hidden = true;
      var nameVal = name.value.trim(), digits = phoneDigits(phone.value);
      var badName = nameVal.length < 2 || nameVal.length > 50, badPhone = digits.length !== 9;
      setInvalid(name, errName, badName);
      setInvalid(phone, errPhone, badPhone);
      if (badName) { name.focus(); return; }
      if (badPhone) { phone.focus(); return; }

      var eventId = uuid();
      var payload = {
        name: nameVal,
        phone: "998" + digits,
        format: format.value,
        region: (document.getElementById("f-region") || {}).value || "",
        level: (document.getElementById("f-level") || {}).value || "",
        source: (document.getElementById("f-source") || {}).value || "",
        months: (document.getElementById("f-source") || {}).getAttribute ? (document.getElementById("f-source").getAttribute("data-months") || "") : "",
        website: website.value,
        lang: lang,
        last: readJSONCookie("tr_last"),
        first: readJSONCookie("tr_first"),
        page: location.href.slice(0, 500),
        eventId: eventId,
        fbp: getCookie("_fbp"),
        fbc: getCookie("_fbc"),
        ttp: getCookie("_ttp")
      };
      busy = true; submit.disabled = true;
      var label = submit.innerHTML;
      submit.innerHTML = '<span class="spinner" aria-hidden="true"></span>' + t("form.sending");

      fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); })
        .then(function (res) {
          if (res.status === 200 && res.body.ok) {
            track("Lead", { content_name: "Kiberxavfsizlik", format: payload.format }, eventId);
            form.hidden = true; thanks.hidden = false; showSuccess(payload); thanks.focus({ preventScroll: true });
          } else if (res.status === 429) showError(t("form.err429"));
          else showError(t("form.errGeneric"));
        })
        .catch(function () { showError(t("form.errNet")); })
        .then(function () { busy = false; submit.disabled = false; submit.innerHTML = label; });
    });
  }

  /* ================= v4: rotator, format chiplari, header ================= */
  function initRotator() {
    var el = document.getElementById("rotator");
    if (!el) return;
    var words = ["Kali Linux", "Veb pentest", "OSINT", "Metasploit", "Burp Suite", "Wi-Fi"];
    var i = 0;
    setInterval(function () {
      i = (i + 1) % words.length;
      el.classList.remove("animate-wordin"); void el.offsetWidth;
      el.textContent = words[i];
      if (!REDUCED) el.classList.add("animate-wordin");
    }, 2200);
  }
  function setFormat(v) {
    var select = document.getElementById("f-format");
    if (select) select.value = v;
    document.querySelectorAll(".fchip").forEach(function (c) {
      c.setAttribute("aria-checked", String(c.getAttribute("data-value") === v));
    });
  }
  function initChips() {
    document.querySelectorAll(".fchip").forEach(function (c) {
      c.addEventListener("click", function () { setFormat(c.getAttribute("data-value")); });
    });
    document.querySelectorAll("[data-format]").forEach(function (a) {
      a.addEventListener("click", function () { setFormat(a.getAttribute("data-format")); });
    });
  }
  function initHeader() {
    var h = document.getElementById("site-header");
    if (!h) return;
    function upd() { h.classList.toggle("scrolled", window.scrollY > 10); }
    window.addEventListener("scroll", upd, { passive: true }); upd();
  }
  function initPlaceholders() {
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-ph"));
      if (v) el.setAttribute("placeholder", v.replace(/<[^>]+>/g, ""));
    });
  }
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setTimeout(initPlaceholders, 0); });
  });

  /* ================= v6: bosqichma-bosqich ro'yxatdan o'tish ================= */
  function initWizard() {
    var form = document.getElementById("lead-form");
    if (!form) return;
    var steps = Array.prototype.slice.call(form.querySelectorAll("[data-step]"));
    var bar = document.getElementById("wiz-bar"), cnt = document.getElementById("wiz-count");
    var back = document.getElementById("wiz-back"), next = document.getElementById("wiz-next"), submit = form.querySelector("button[type=submit]");
    var dots = Array.prototype.slice.call(document.querySelectorAll("[data-dot]"));
    var cur = 0;
    var nameEl = document.getElementById("f-name"), phoneEl = document.getElementById("f-phone");
    var errName = document.getElementById("err-name"), errPhone = document.getElementById("err-phone");

    function valid(i, show) {
      var k = steps[i].getAttribute("data-step");
      if (k === "name") {
        var bad = nameEl.value.trim().replace(/[^A-Za-zА-Яа-яЁёЎўҚқҒғҲҳʻʼ'‘’ -]/g, "").length < 2;
        if (show) { errName.hidden = !bad; nameEl.setAttribute("aria-invalid", String(bad)); if (bad) { shake(nameEl); nameEl.focus(); } }
        return !bad;
      }
      if (k === "phone") {
        var badP = phoneDigits(phoneEl.value).length !== 9;
        if (show) { errPhone.hidden = !badP; phoneEl.setAttribute("aria-invalid", String(badP)); if (badP) { shake(phoneEl); phoneEl.focus(); } }
        return !badP;
      }
      return true;
    }
    function go(i) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach(function (s, j) { s.hidden = j !== cur; });
      var last = cur === steps.length - 1;
      back.hidden = cur === 0; next.hidden = last; submit.hidden = !last;
      if (bar) bar.style.width = ((cur + 1) / steps.length * 100) + "%";
      if (cnt) cnt.textContent = (cur + 1) + " / " + steps.length;
      dots.forEach(function (d, j) {
        d.setAttribute("data-state", j < cur ? "done" : j === cur ? "now" : "todo");
      });
      var inp = steps[cur].querySelector("input:not([type=hidden]), select");
      if (inp && document.activeElement && form.contains(document.activeElement)) setTimeout(function () { inp.focus(); }, 30);
    }
    var skip = {};
    function forward() {
      if (!valid(cur, true)) return;
      var n = cur + 1;
      while (n < steps.length - 1 && skip[steps[n].getAttribute("data-step")]) n++;
      go(n);
    }
    function backward() {
      var n = cur - 1;
      while (n > 0 && skip[steps[n].getAttribute("data-step")]) n--;
      go(n);
    }
    next.addEventListener("click", forward);
    back.addEventListener("click", backward);
    form.addEventListener("submit", function (e) {
      if (cur < steps.length - 1) { e.preventDefault(); e.stopImmediatePropagation(); forward(); }
    }, true);
    // tanlov tugmalari (hudud, format, daraja) — bosilganda keyingi qadamga o'tadi
    form.querySelectorAll("[data-pick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var target = document.getElementById(b.getAttribute("data-pick"));
        if (target) target.value = b.getAttribute("data-value");
        b.parentNode.querySelectorAll("[data-pick]").forEach(function (o) { o.setAttribute("aria-checked", String(o === b)); });
        if (cur < steps.length - 1) setTimeout(forward, 180);
      });
    });
    // har bo'lim ostidagi qisqa formalar
    // bo'lib to'lash kalkulyatori
    var calcOut = document.getElementById("calc-out");
    document.querySelectorAll(".calc-opt").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = Number(b.getAttribute("data-months"));
        document.querySelectorAll(".calc-opt").forEach(function (o) {
          var on = o === b;
          o.setAttribute("aria-pressed", String(on));
          o.classList.toggle("border-ink", on); o.classList.toggle("bg-ink", on); o.classList.toggle("text-white", on);
          o.classList.toggle("border-line", !on); o.classList.toggle("bg-white", !on);
        });
        if (calcOut) calcOut.textContent = Math.round(6000000 / m).toLocaleString("ru-RU").replace(/,/g, " ");
        b.closest("form").setAttribute("data-months", String(m));
      });
    });

    // terminal blokidagi hudud tugmalari
    document.querySelectorAll(".rchip").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.closest("form"), h = f.querySelector(".q-region");
        if (h) h.value = b.getAttribute("data-value");
        f.querySelectorAll(".rchip").forEach(function (o) { o.setAttribute("aria-checked", String(o === b)); });
      });
    });

    // har bo'limdagi qisqa formalar (har biri o'z ko'rinishida)
    document.querySelectorAll(".quick").forEach(function (q) {
      var ph = q.querySelector(".q-phone"), rg = q.querySelector(".q-region"), err = q.querySelector(".q-err");
      ph.addEventListener("focus", function () { if (!ph.value) ph.value = "+998 "; });
      ph.addEventListener("blur", function () { if (phoneDigits(ph.value).length === 0) ph.value = ""; });
      ph.addEventListener("input", function () { ph.value = formatPhone(phoneDigits(ph.value)); if (err) err.hidden = true; });
      q.addEventListener("submit", function (e) {
        e.preventDefault();
        if (phoneDigits(ph.value).length !== 9) { if (err) err.hidden = false; ph.setAttribute("aria-invalid", "true"); shake(ph); ph.focus(); return; }
        var qb = q.querySelector('button[type="submit"]');
        if (qb && !qb.dataset.html) { qb.dataset.html = qb.innerHTML; qb.innerHTML = "✓ " + (t("toast.saved") || "Saqlandi"); qb.classList.add("is-done"); setTimeout(function () { qb.innerHTML = qb.dataset.html; delete qb.dataset.html; qb.classList.remove("is-done"); }, 2200); }
        toast(t("toast.phone") || "Raqamingiz saqlandi — yana bir-ikki savol qoldi");
        ph.removeAttribute("aria-invalid");
        phoneEl.value = ph.value; skip.phone = true;
        if (rg && rg.value) {
          document.getElementById("f-region").value = rg.value; skip.region = true;
          form.querySelectorAll('[data-pick="f-region"]').forEach(function (o) { o.setAttribute("aria-checked", String(o.getAttribute("data-value") === rg.value)); });
        }
        var fmt = q.getAttribute("data-format");
        if (fmt) {
          document.getElementById("f-format").value = fmt; skip.format = true;
          form.querySelectorAll('[data-pick="f-format"]').forEach(function (o) { o.setAttribute("aria-checked", String(o.getAttribute("data-value") === fmt)); });
        }
        var src = document.getElementById("f-source");
        if (src) { src.value = q.getAttribute("data-source") || "quick"; src.setAttribute("data-months", q.getAttribute("data-months") || (q.querySelector(".calc-opt") ? "12" : "")); }
        track("QuickForm", { source: src ? src.value : "" });
        document.getElementById("royxat").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
        go(0);
        var note = document.getElementById("wiz-note"); if (note) note.hidden = false;
        setTimeout(function () { nameEl.focus({ preventScroll: true }); }, 600);
      });
    });
    go(0);
  }

  /* ================= v8: animatsiyalar ================= */
  function initProgress() {
    var bar = document.getElementById("scroll-progress");
    if (!bar) return;
    var ticking = false;
    function upd() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ")";
      ticking = false;
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }
  function initCountUp() {
    var els = document.querySelectorAll("[data-count]");
    if (!els.length) return;
    function fmt(v, dec) { return dec ? v.toFixed(dec).replace(".", ",") : String(Math.round(v)); }
    function run(el) {
      var to = parseFloat(el.getAttribute("data-count")), dec = Number(el.getAttribute("data-dec") || 0), t0 = null, dur = 1400;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(to * e, dec);
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if (REDUCED || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  }
  function initTilt() {
    if (REDUCED || !window.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll("#dastur article.card, #kim article.card").forEach(function (c) {
      c.addEventListener("mousemove", function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = "perspective(900px) rotateX(" + (-y * 6) + "deg) rotateY(" + (x * 6) + "deg) translateY(-4px)";
      });
      c.addEventListener("mouseleave", function () { c.style.transform = ""; });
    });
  }

  /* ================= v11: mayda detallar ================= */
  function toast(msg, kind) {
    var box = document.getElementById("toast"); if (!box) return;
    var el = document.createElement("div");
    el.className = "toast " + (kind === "err" ? "toast-err" : "");
    el.innerHTML = '<span class="toast-ic">' + (kind === "err" ? "!" : "✓") + "</span><span></span>";
    el.lastChild.textContent = msg;
    box.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("show"); });
    setTimeout(function () { el.classList.remove("show"); setTimeout(function () { el.remove(); }, 400); }, 3200);
  }
  window.trToast = toast;

  function shake(el) {
    if (!el) return;
    el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
    if (navigator.vibrate) safe(function () { navigator.vibrate(30); });
  }
  window.trShake = shake;

  function maskPhone(d) { return "+998 " + d.slice(0, 2) + " " + d.slice(2, 5) + " " + "**" + " " + d.slice(7, 9); }

  function confetti() {
    if (REDUCED) return;
    var c = document.getElementById("confetti"); if (!c || !c.getContext) return;
    var ctx = c.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    var cols = ["#FA6C1C", "#FFB27A", "#01101C", "#FFFFFF", "#FFD9C2"], ps = [];
    var ox = innerWidth / 2, oy = innerHeight * 0.45;
    var card = document.getElementById("thanks");
    if (card) { var r = card.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + 60; }
    for (var i = 0; i < 140; i++) {
      var ang = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 9;
      ps.push({ x: ox, y: oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 6, w: 6 + Math.random() * 6, h: 3 + Math.random() * 4,
        r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length], hex: Math.random() < .25 });
    }
    var t0 = performance.now();
    (function frame(ts) {
      var dt = ts - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
      ps.forEach(function (p) {
        p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - dt / 2600);
        if (p.hex) { ctx.strokeStyle = "#FA6C1C"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, -5); ctx.lineTo(7, -5); ctx.lineTo(7, -1); ctx.lineTo(2, 5); ctx.lineTo(-7, 5); ctx.lineTo(-7, 1); ctx.closePath(); ctx.stroke(); }
        else { ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        ctx.restore();
      });
      if (dt < 2700) requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  function showSuccess(p) {
    var lab = function (sel) { var o = document.querySelector(sel); return o ? o.textContent.trim() : ""; };
    var set = function (id, v) { var e = document.getElementById(id); if (e) e.textContent = v || "—"; };
    set("ty-name", p.name);
    set("ty-phone", maskPhone(String(p.phone).slice(3)));
    set("ty-format", lab('[data-pick="f-format"][aria-checked="true"]') || p.format);
    set("ty-region", lab('[data-pick="f-region"][aria-checked="true"]') || p.region);
    set("ty-level", lab('[data-pick="f-level"][aria-checked="true"]') || p.level);
    document.querySelectorAll("[data-dot]").forEach(function (d) { d.setAttribute("data-state", "done"); });
    var card = document.getElementById("thanks");
    if (card) card.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" });
    setTimeout(confetti, 250);
    toast(t("toast.done") || "Ariza qabul qilindi");
  }

  function initValidHints() {
    document.querySelectorAll('input[type="tel"]').forEach(function (inp) {
      inp.addEventListener("input", function () { inp.classList.toggle("is-valid", phoneDigits(inp.value).length === 9); });
    });
    var nm = document.getElementById("f-name");
    if (nm) nm.addEventListener("input", function () { nm.classList.toggle("is-valid", nm.value.trim().length >= 2); });
  }

  function initScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('#menu nav a[href^="#"]'));
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (l) { var sec = document.querySelector(l.getAttribute("href")); if (sec) map[sec.id] = l; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { links.forEach(function (l) { l.removeAttribute("aria-current"); }); if (map[e.target.id]) map[e.target.id].setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  function initToTop() {
    var b = document.getElementById("to-top"); if (!b) return;
    window.addEventListener("scroll", function () {
      var on = window.scrollY > 1200;
      b.classList.toggle("opacity-0", !on); b.classList.toggle("pointer-events-none", !on);
    }, { passive: true });
    b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" }); });
  }

  function initFaqAnim() {
    var items = Array.prototype.slice.call(document.querySelectorAll(".faq-item"));
    items.forEach(function (it) {
      var btn = it.querySelector(".faq-q");
      btn.addEventListener("click", function () {
        var willOpen = !it.classList.contains("is-open");
        items.forEach(function (o) { o.classList.remove("is-open"); o.querySelector(".faq-q").setAttribute("aria-expanded", "false"); });
        if (willOpen) { it.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); }
      });
    });
  }


  /* Bino foni: aylantirganda yaqinlashib-uzoqlashadi */
  function initBinoZoom() {
    var sec = document.getElementById("bino"), wrap = sec && sec.querySelector(".bino-zoom");
    if (!wrap || REDUCED) return;
    var ticking = false;
    function upd() {
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
      var sc = 1 + 0.16 * Math.sin(p * Math.PI);        // o'rtada eng yaqin, keyin yana uzoqlashadi
      var ty = (0.5 - p) * 60;                              // yengil parallaks
      wrap.style.transform = "translate3d(0," + ty.toFixed(1) + "px,0) scale(" + sc.toFixed(3) + ")";
      ticking = false;
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener("resize", upd);
    upd();
  }

  /* ================= start ================= */
  initTerminal();
  initLang();
  captureAttribution();
  initMetaPixel();
  initGtag();
  initTikTok();
  initYandex();
  initEventTracking();
  initMenu();
  initStickyCta();
  initFormatButtons();
  initCookieBanner();
  initForm();
  initReveal();
  initTabs();
  initRotator();
  initChips();
  initHeader();
  initPlaceholders();
  initWizard();
  initProgress();
  initCountUp();
  initTilt();
  initValidHints();
  initScrollSpy();
  initToTop();
  initFaqAnim();
  initBinoZoom();
})();
