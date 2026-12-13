/* UI: language toggle, theme toggle, typed role line, reveals, active nav. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var LANG_KEY = "rm-lang";
  var THEME_KEY = "rm-theme";

  var TITLES = {
    en: "Rabea Mahmoud — Front-end Developer in Tanta, Egypt",
    ar: "ربيع محمود — مطوّر واجهات في طنطا، مصر"
  };
  var ROLES = {
    en: ["Web Developer", "Front-end Developer", "Data Analysis", "Building small sites"],
    ar: ["مطوّر ويب", "مطوّر واجهات", "تحليل البيانات", "بناء مواقع صغيرة"]
  };
  var LABELS = {
    en: { lang: "Switch to Arabic", theme: "Switch to light theme", themeDark: "Switch to dark theme", nav: "Sections" },
    ar: { lang: "التبديل إلى الإنجليزية", theme: "التبديل إلى الوضع الفاتح", themeDark: "التبديل إلى الوضع الغامق", nav: "أقسام الصفحة" }
  };

  var langBtn = document.getElementById("lang-toggle");
  var themeBtn = document.getElementById("theme-toggle");
  var nav = document.querySelector(".site-nav");
  var roleEl = document.getElementById("role");

  var lang = "en";
  try { lang = localStorage.getItem(LANG_KEY) === "ar" ? "ar" : "en"; } catch (e) {}

  /* ---------- language ---------- */
  function applyLang(next) {
    lang = next === "ar" ? "ar" : "en";
    var isAr = lang === "ar";
    root.setAttribute("lang", isAr ? "ar" : "en");
    root.setAttribute("dir", isAr ? "rtl" : "ltr");
    document.title = TITLES[lang];

    var nodes = document.querySelectorAll("[data-en][data-ar]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var text = el.getAttribute(isAr ? "data-ar" : "data-en");
      if (text !== null && text !== "") el.textContent = text;
      else if (text === "") el.textContent = "";
    }

    if (langBtn) {
      var label = langBtn.querySelector("[data-en]");
      if (label) label.textContent = isAr ? "EN" : "AR";
      langBtn.setAttribute("aria-label", LABELS[lang].lang);
    }
    if (nav) nav.setAttribute("aria-label", LABELS[lang].nav);
    updateThemeLabel();

    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    startRoles();
  }

  /* ---------- theme ---------- */
  function applyTheme(next, remember) {
    root.setAttribute("data-theme", next === "light" ? "light" : "dark");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "light" ? "#f5f7f6" : "#0e1416");
    updateThemeLabel();
    if (remember) { try { localStorage.setItem(THEME_KEY, next); } catch (e) {} }
    if (window.__rmStage && window.__rmStage.retheme) window.__rmStage.retheme();
  }
  function updateThemeLabel() {
    if (!themeBtn) return;
    var isLight = root.getAttribute("data-theme") === "light";
    var l = LABELS[lang];
    themeBtn.setAttribute("aria-label", isLight ? l.themeDark : l.theme);
    themeBtn.setAttribute("aria-pressed", isLight ? "true" : "false");
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      applyTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light", true);
    });
  }
  if (langBtn) {
    langBtn.addEventListener("click", function () { applyLang(lang === "ar" ? "en" : "ar"); });
  }

  /* follow the system only while the visitor hasn't chosen */
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: light)");
    var onChange = function (e) {
      var stored = null;
      try { stored = localStorage.getItem(THEME_KEY); } catch (err) {}
      if (!stored) applyTheme(e.matches ? "light" : "dark", false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  /* ---------- typed role line ---------- */
  var roleTimer = null;
  function startRoles() {
    if (!roleEl) return;
    var list = ROLES[lang] || ROLES.en;
    if (roleTimer) { clearTimeout(roleTimer); roleTimer = null; }
    if (reduce) { roleEl.textContent = list[0]; return; }
    var idx = 0, pos = 0, deleting = false;
    (function tick() {
      var word = list[idx];
      pos += deleting ? -1 : 1;
      roleEl.textContent = word.slice(0, pos);
      var delay = deleting ? 32 : 58;
      if (!deleting && pos >= word.length) { deleting = true; delay = 1800; }
      else if (deleting && pos <= 0) { deleting = false; idx = (idx + 1) % list.length; delay = 260; }
      roleTimer = setTimeout(tick, delay);
    })();
  }

  /* ---------- reveal ---------- */
  var items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    for (var i = 0; i < items.length; i++) items[i].classList.add("in");
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    for (var j = 0; j < items.length; j++) io.observe(items[j]);
  }

  /* ---------- active nav ---------- */
  var links = [].slice.call(document.querySelectorAll(".site-nav a"));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
  if (sections.length && "IntersectionObserver" in window) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { navIO.observe(s); });
  }

  applyLang(lang);
  applyTheme(root.getAttribute("data-theme") || "dark", false);
})();

/* ---------- intro: the name writes itself on, then the hero settles ---------- */
(function () {
  "use strict";
  var root = document.documentElement;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { root.classList.add("intro-done"); return; }
  root.classList.add("intro");
  var done = false;
  function finish() {
    if (done) return;
    done = true;
    root.classList.remove("intro");
    root.classList.add("intro-done");
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("wheel", onScroll);
  }
  function onScroll() { if (window.scrollY > 24) finish(); }
  function onKey(e) { if (e.key === "Escape" || e.key === " " || e.key === "Enter") finish(); }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("wheel", onScroll, { passive: true });
  window.addEventListener("keydown", onKey);
  setTimeout(finish, 2000);
})();

/* ---------- a little life on scroll: one number, used by CSS ---------- */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var root = document.documentElement, y = 0, queued = false;
  function apply() { queued = false; root.style.setProperty("--sy", String(y)); }
  window.addEventListener("scroll", function () {
    y = window.scrollY || 0;
    if (!queued) { queued = true; requestAnimationFrame(apply); }
  }, { passive: true });
})();
