/* UI: language toggle, theme toggle, typed role line, reveals, active nav. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var LANG_KEY = "rm-lang";
  var THEME_KEY = "rm-theme";

  var TITLES = {
    en: "Rabea Mahmoud — Full Stack Developer",
    ar: "ربيع محمود — مطوّر Full Stack"
  };
  var ROLES = {
    /* one role only: the page copy, the About heading and the CV all say
       Full Stack Developer, so the typed line must not contradict them */
    en: ["Full Stack Developer"],
    ar: ["مطوّر Full Stack"]
  };
  var LABELS = {
    en: { lang: "Switch to Arabic", theme: "Switch to light theme", themeDark: "Switch to dark theme", nav: "Sections", menu: "Menu", menuClose: "Close menu" },
    ar: { lang: "التبديل إلى الإنجليزية", theme: "التبديل إلى الوضع الفاتح", themeDark: "التبديل إلى الوضع الغامق", nav: "أقسام الصفحة", menu: "القائمة", menuClose: "إغلاق القائمة" }
  };

  var langBtn = document.getElementById("lang-toggle");
  var themeBtn = document.getElementById("theme-toggle");
  var nav = document.querySelector(".site-nav");
  var roleEl = document.getElementById("role");
  var navBtn = document.getElementById("nav-toggle");
  var head = document.querySelector(".site-head");

  var lang = "en";
  try { lang = localStorage.getItem(LANG_KEY) === "ar" ? "ar" : "en"; } catch (e) {}

  /* ---------- language ---------- */
  var ORDER_MSG = {
    en: "Hi Rabea, I saw your portfolio and I would like to know more about getting a site built.",
    ar: "\u0645\u0633\u0627\u0621 \u0627\u0644\u062e\u064a\u0631\u060c \u0634\u0641\u062a \u0627\u0644\u0628\u0648\u0631\u062a\u0641\u0648\u0644\u064a\u0648 \u0648\u0639\u0627\u064a\u0632 \u0623\u0639\u0631\u0641 \u062a\u0641\u0627\u0635\u064a\u0644 \u0639\u0646 \u0639\u0645\u0644 \u0645\u0648\u0642\u0639."
  };
  function orderHref(isAr) {
    return "https://wa.me/201002912381?text=" + encodeURIComponent(ORDER_MSG[isAr ? "ar" : "en"]);
  }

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

    /* the "Order your site" buttons open WhatsApp with a message in the page language */
    var ctaNodes = document.querySelectorAll(".nav-cta");
    for (var c = 0; c < ctaNodes.length; c++) {
      ctaNodes[c].setAttribute("href", orderHref(isAr));
      ctaNodes[c].setAttribute("target", "_blank");
      ctaNodes[c].setAttribute("rel", "noopener noreferrer");
    }

    if (langBtn) {
      var label = langBtn.querySelector("[data-en]");
      if (label) label.textContent = isAr ? "EN" : "AR";
      langBtn.setAttribute("aria-label", LABELS[lang].lang);
    }
    if (nav) nav.setAttribute("aria-label", LABELS[lang].nav);
    if (navBtn && head && !head.classList.contains("is-open")) navBtn.setAttribute("aria-label", LABELS[lang].menu);
    var nameH1 = document.querySelector(".hero h1");
    if (nameH1) nameH1.setAttribute("aria-label", isAr ? "ربيع محمود" : "Rabea Mahmoud");
    updateThemeLabel();

    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    startRoles();
    if (window.__rmStage && window.__rmStage.relayout) window.__rmStage.relayout();
  }

  /* ---------- theme ---------- */
  function applyTheme(next, remember) {
    root.setAttribute("data-theme", next === "light" ? "light" : "dark");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "light" ? "#f7f3ea" : "#0b1113");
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
  var roleWrap = document.querySelector(".role-wrap");
  function sizeRole() {
    if (!roleEl || !roleWrap) return;
    var list = ROLES[lang] || ROLES.en;
    var cs = getComputedStyle(roleEl);
    var probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;font-family:" + cs.fontFamily + ";font-size:" + cs.fontSize + ";font-weight:" + cs.fontWeight + ";letter-spacing:" + cs.letterSpacing;
    document.body.appendChild(probe);
    var widest = 0;
    for (var i = 0; i < list.length; i++) {
      probe.textContent = list[i];
      widest = Math.max(widest, probe.getBoundingClientRect().width);
    }
    probe.remove();
    roleWrap.style.minWidth = Math.ceil(widest) + "px";
  }
  if (window.addEventListener) { window.addEventListener("resize", function () { sizeRole(); }); }

  function startRoles() {
    if (!roleEl) return;
    var list = ROLES[lang] || ROLES.en;
    sizeRole();
    if (roleTimer) { clearTimeout(roleTimer); roleTimer = null; }
    if (reduce) { roleEl.textContent = list[0]; return; }
    var idx = 0, pos = 0, deleting = false;
    (function tick() {
      var word = list[idx];
      pos += deleting ? -1 : 1;
      roleEl.textContent = word.slice(0, pos);
      var delay = deleting ? 32 : 58;
      if (!deleting && pos >= word.length) {
        if (list.length === 1) { roleEl.textContent = word; return; }
        deleting = true; delay = 1600;
      }
      else if (deleting && pos <= 0) { deleting = false; idx = (idx + 1) % list.length; pos = 1; roleEl.textContent = list[idx].slice(0, 1); delay = 58; }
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

  /* ---------- the phone menu ---------- */
  if (navBtn && nav && head) {
    var setOpen = function (open) {
      head.classList.toggle("is-open", open);
      navBtn.setAttribute("aria-expanded", open ? "true" : "false");
      navBtn.setAttribute("aria-label", open ? LABELS[lang].menuClose : LABELS[lang].menu);
    };
    navBtn.addEventListener("click", function () { setOpen(!head.classList.contains("is-open")); });
    nav.addEventListener("click", function (e) {
      var hit = e.target && e.target.closest ? e.target.closest("a") : null;
      if (hit) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && head.classList.contains("is-open")) { setOpen(false); navBtn.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 720) setOpen(false); });
  }

  /* ---------- copy the email ---------- */
  var copyBtn = document.getElementById("copy-email");
  if (copyBtn) {
    var copyStatus = document.getElementById("copy-email-status");
    var copyAddr = copyBtn.getAttribute("data-email") || "rabehabo321@gmail.com";
    var copyBase = copyStatus ? copyStatus.textContent : copyAddr;
    var copyDone = function () {
      copyBtn.setAttribute("data-copied", "true");
      if (copyStatus) copyStatus.textContent = lang === "ar" ? "تم النسخ ✓" : "Copied ✓";
      setTimeout(function () {
        copyBtn.setAttribute("data-copied", "false");
        if (copyStatus) copyStatus.textContent = copyBase;
      }, 2400);
    };
    var copyFallback = function () {
      var ta = document.createElement("textarea");
      ta.value = copyAddr; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); copyDone(); } catch (err) {}
      document.body.removeChild(ta);
    };
    copyBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(copyAddr).then(copyDone, copyFallback);
      } else copyFallback();
    });
  }

  /* ---------- the floating WhatsApp button steps aside for text ---------- */
  /* it keeps a clear box: any heading or the price line inside that box pushes
     it away, and so does the footer. Nothing ever sits under it. */
  var fab = document.querySelector(".wa-fab");
  var foot = document.querySelector(".o-foot");
  if (fab) {
    var fabHeads = [].slice.call(document.querySelectorAll(".orig h2, .orig .price-line, .msg-build"));
    var fabRaf = 0;
    var fabUpdate = function () {
      fabRaf = 0;
      var r = fab.getBoundingClientRect();
      var pad = 10;
      var blocked = fabHeads.some(function (h) {
        var b = h.getBoundingClientRect();
        if (!b.width || !b.height) return false;
        return b.left < r.right + pad && b.right > r.left - pad &&
               b.top < r.bottom + pad && b.bottom > r.top - pad;
      });
      if (!blocked && foot) {
        blocked = foot.getBoundingClientRect().top < r.bottom;
      }
      fab.classList.toggle("is-hidden", blocked);
    };
    var fabQueue = function () { if (!fabRaf) fabRaf = requestAnimationFrame(fabUpdate); };
    window.addEventListener("scroll", fabQueue, { passive: true });
    window.addEventListener("resize", fabQueue);
    window.addEventListener("load", fabQueue);
    fabUpdate();
  }

  /* if the browser blocks the WhatsApp tab, the button falls back to the contact block */
  var ctas = document.querySelectorAll(".nav-cta");
  for (var ci = 0; ci < ctas.length; ci++) {
    ctas[ci].addEventListener("click", function (e) {
      var win = null;
      try { win = window.open(this.href, "_blank"); } catch (err) { win = null; }
      if (!win) {
        e.preventDefault();
        var target = document.getElementById("contact");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        e.preventDefault();
      }
    });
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
/* v7: the original portfolio's motion, kept on the sections that use its design.
   Reveal on scroll, the technical bars filling when they come into view, and the
   Arabic placeholders on the contact form (v5's language toggle only rewrites
   text nodes, so attributes need their own pass). */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  /* ---------- reveal on scroll, as in the original ---------- */
  var targets = document.querySelectorAll(
    "#services .sub-title, .services-list > div, .sub-title--band, .container1, .main-text h2, .portfolio-content .row, .contact-text, .contact-actions"
  );

  if (!reduce && "IntersectionObserver" in window) {
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      el.classList.add("reveal-on-scroll");
      var siblings = el.parentElement
        ? [].slice.call(el.parentElement.children).filter(function (s) {
            return s.classList && s.classList.contains("reveal-on-scroll");
          })
        : [];
      var idx = siblings.indexOf(el);
      el.style.setProperty("--reveal-delay", Math.min(idx < 0 ? 0 : idx, 3) * 90 + "ms");
    }
    document.body.classList.add("reveal-ready");

    var io = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

    for (var j = 0; j < targets.length; j++) io.observe(targets[j]);

  }

  /* ---------- attribute translations ---------- */
  function applyAttrs() {
    var isAr = root.getAttribute("lang") === "ar";
    var fields = document.querySelectorAll("[data-ph-en][data-ph-ar]");
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      f.setAttribute("placeholder", f.getAttribute(isAr ? "data-ph-ar" : "data-ph-en"));
    }
    var submits = document.querySelectorAll('input[type="submit"][data-en][data-ar]');
    for (var k = 0; k < submits.length; k++) {
      var s = submits[k];
      s.value = s.getAttribute(isAr ? "data-ar" : "data-en");
    }
    var groups = document.querySelectorAll("[data-grp-en][data-grp-ar]");
    for (var m = 0; m < groups.length; m++) {
      var g = groups[m];
      g.setAttribute("aria-label", g.getAttribute(isAr ? "data-grp-ar" : "data-grp-en"));
    }
  }

  applyAttrs();
  if (window.MutationObserver) {
    new MutationObserver(applyAttrs).observe(root, { attributes: true, attributeFilter: ["lang", "dir"] });
  }
})();
/* v5 hero: the 3D is the design. Eight glossy forms in one physical-material
   family (clearcoat, chrome, frosted glass, matte clay), lit by a generated room
   environment, drifting on their own axes. Scroll dollies the camera through
   them. Procedural, so it is a few KB and works offline; DPR capped for phones. */
(function () {
  "use strict";
  var canvas = document.getElementById("scene");
  if (!canvas) return;
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var narrow = window.innerWidth < 760;
  var rtl = document.documentElement.getAttribute("dir") === "rtl";
  function hasWebGL() {
    try { var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); }
    catch (e) { return false; }
  }
  if (!hasWebGL()) { root.classList.add("no3d"); return; }
  /* a phone shows the contour background and the type; the glossy forms are not
     visible at that width, so the ~700KB three.js build is not downloaded there */
  if (window.innerWidth <= 720) { return; }

  /* the 3D build is heavy: fetch it once the page has loaded and the browser is
     idle, so it never competes with the first paint */
  var idleReady = new Promise(function (res) {
    var fire = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 500); })(res, { timeout: 1500 }); };
    if (document.readyState === "complete") fire(); else window.addEventListener("load", fire);
  });
  idleReady.then(function () {
    return Promise.all([
      import("three"),
      import("three/addons/environments/RoomEnvironment.js").catch(function () { return null; })
    ]);
  }).then(function (mods) {
    var THREE = mods[0], ROOM = mods[1];
    var stage = canvas.parentElement;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 10);

    /* the environment is what makes the gloss read: a room probe, prefiltered */
    var envOK = false;
    try {
      var pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      if (ROOM && ROOM.RoomEnvironment) {
        scene.environment = pmrem.fromScene(new ROOM.RoomEnvironment(), 0.04).texture;
        envOK = !!scene.environment;
      }
      if (!envOK) {
        var ec = document.createElement("canvas");
        ec.width = 512; ec.height = 256;
        var ex = ec.getContext("2d");
        var grad = ex.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, "#fdf6e6"); grad.addColorStop(0.45, "#9fb2ab");
        grad.addColorStop(0.55, "#22302d"); grad.addColorStop(1, "#0b1113");
        ex.fillStyle = grad; ex.fillRect(0, 0, 512, 256);
        ex.fillStyle = "rgba(255,255,255,0.95)"; ex.beginPath(); ex.arc(120, 52, 46, 0, 7); ex.fill();
        ex.fillStyle = "rgba(53,185,139,0.9)"; ex.beginPath(); ex.arc(380, 74, 60, 0, 7); ex.fill();
        var etex = new THREE.CanvasTexture(ec);
        etex.mapping = THREE.EquirectangularReflectionMapping;
        if (THREE.SRGBColorSpace) etex.colorSpace = THREE.SRGBColorSpace;
        scene.environment = pmrem.fromEquirectangular(etex).texture;
        envOK = !!scene.environment;
      }
      if ("environmentIntensity" in scene) scene.environmentIntensity = 1.2;
    } catch (e) { root.classList.add("noenv"); }
    root.classList.toggle("noenv", !envOK);
    var key = new THREE.DirectionalLight(0xfff4e2, 1.6);
    key.position.set(3, 5, 6); scene.add(key);
    var rim = new THREE.DirectionalLight(0x35b98b, 1.0);
    rim.position.set(-5, -2, 4); scene.add(rim);

    var M = {
      mint: new THREE.MeshPhysicalMaterial({ color: 0x35b98b, roughness: 0.28, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.08 }),
      chrome: new THREE.MeshPhysicalMaterial({ color: 0xdfe7e4, roughness: 0.06, metalness: 1 }),
      clay: new THREE.MeshPhysicalMaterial({ color: 0x9ad7bf, roughness: 1, metalness: 0 }),
      ink: new THREE.MeshPhysicalMaterial({ color: 0x121a1c, roughness: 0.15, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
      pearl: new THREE.MeshPhysicalMaterial({ color: 0xf3ece0, roughness: 0.35, metalness: 0.0, clearcoat: 0.8, iridescence: 0.6, iridescenceIOR: 1.3 }),
      glass: narrow
        ? new THREE.MeshPhysicalMaterial({ color: 0xcdeee2, roughness: 0.35, metalness: 0.05, clearcoat: 1 })
        : new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, transmission: 0.92, thickness: 0.9, ior: 1.35, transparent: true })
    };

    var group = new THREE.Group();
    scene.add(group);

    /* on a pale page the near-white pearl cone disappears: tint the pale
       materials with the page theme so every prop keeps its edge */
    function tintForTheme() {
      var light = document.documentElement.getAttribute("data-theme") === "light";
      if (M.pearl) M.pearl.color.set(light ? 0xbcd3c8 : 0xf3ece0);
      if (M.chrome) M.chrome.color.set(light ? 0x9fb2aa : 0xdfe7e4);
    }
    tintForTheme();
    if (window.MutationObserver) {
      new MutationObserver(tintForTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }

    function roundedBox(s, r) {
      var g = new THREE.BoxGeometry(s, s, s, 4, 4, 4);
      return g;
    }
    /* One family, five objects, one scale: mint ceramic and chrome, laid along a
       loose diagonal that runs from the name out to the portrait and the right edge. */
    var items = []; /* hero props switched off 21 Dec 14:22 at Rabea's request */
    if (narrow) items = [items[0]]; /* phones: one prop, placed by measurement so it cannot touch text */

    /* a soft contact shadow under each prop so they sit on something */
    function shadowTex() {
      var c = document.createElement("canvas"); c.width = c.height = 128;
      var x = c.getContext("2d");
      var g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, "rgba(0,0,0,0.55)");
      g.addColorStop(0.55, "rgba(0,0,0,0.22)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      var t = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    var SHADOW = shadowTex();
    var props = [];
    items.forEach(function (it, i) {
      if (narrow && it.p[1] < -1) return; /* on phones the low props would land on the buttons */
      var m = new THREE.Mesh(it.geo, it.mat);
      var pp = (narrow && it.pn) ? it.pn : it.p;
      if (rtl && !narrow) pp = [-pp[0], pp[1], pp[2]];
      m.position.set(pp[0], pp[1], pp[2]);
      m.rotation.set(i * 0.4, i * 0.7, i * 0.2);
      group.add(m);
      var sh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 2.4),
        new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, depthWrite: false, opacity: 0.9 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(pp[0], pp[1] - 1.15, pp[2]);
      group.add(sh);
      props.push({ m: m, sh: sh, y0: pp[1], ph: i * 0.9, sp: 0.12 + (i % 4) * 0.05, ax: i % 3, base: [pp[0], pp[1], pp[2]] });
    });

    /* On phones the only prop is placed by measurement, not by hand: it goes in the
       empty band between the availability line and the portrait, and is hidden if
       that band cannot hold it. */
    /* last resort on phones: no empty band to sit in, so the prop tucks against
       the top corner of the portrait, faint, instead of leaving a dead canvas */
    function behindPortrait() {
      var o = props[0];
      var fig = document.querySelector(".portrait-wrap");
      if (!o || !fig) { if (o) { o.m.visible = false; if (o.sh) o.sh.visible = false; } return; }
      var stageRect = stage.getBoundingClientRect();
      var r = fig.getBoundingClientRect();
      var w = stage.clientWidth || window.innerWidth, h = stage.clientHeight || window.innerHeight;
      var sx = r.left - stageRect.left + r.width * 0.16;
      var sy = r.top - stageRect.top + r.height * 0.06;
      var tan = Math.tan(camera.fov * Math.PI / 360), asp = camera.aspect, d = camera.position.z - 0.4, k = group.scale.x;
      var nx = (sx / w) * 2 - 1, ny = 1 - (sy / h) * 2;
      o.m.visible = true;
      o.m.scale.setScalar(0.5);
      if (o.m.material) {
        o.m.material.transparent = true;
        o.m.material.opacity = 0.34;
        o.m.material.depthWrite = false;
      }
      if (o.sh) o.sh.visible = false;
      o.m.position.set((nx * tan * asp * d + camera.position.x) / k,
                       ((ny * tan * d + camera.position.y) - group.position.y) / k,
                       0.2 / k);
      o.y0 = o.m.position.y; o.ph = 0; o.sp = 0.05; o.ax = 0;
      window.__rmBand = { mode: "behind-portrait" };
    }

    function phonePlace() {
      if (!narrow || !props.length) return;
      var o = props[0];
      camera.updateMatrixWorld(true);
      var stageTop = stage.getBoundingClientRect().top;
      var h = stage.clientHeight || window.innerHeight;
      var R = function (sel) { var e = document.querySelector(sel); if (!e) return null; var r = e.getBoundingClientRect(); return { top: r.top - stageTop, bottom: r.bottom - stageTop }; };
      var st = R(".hero .status"), fig = R(".portrait-wrap"), h1 = R(".hero h1"), nav = R("header") || R(".site-header") || R("nav");
      var tan = Math.tan(camera.fov * Math.PI / 360), asp = camera.aspect, d = camera.position.z - 0.4, k = group.scale.x;
      var pxPerWorld = (h / 2) / (tan * asp * d);
      /* pick the first band that is really empty, top to bottom */
      var b1t = st ? st.bottom + 6 : 0, b1b = fig ? fig.top - 6 : 0;
      var eb = R(".hero .eyebrow"), yr = R(".hero-year");
      var tops = [eb, yr, h1].filter(Boolean).map(function (r) { return r.top; });
      var b2t = nav ? nav.bottom + 6 : 70, b2b = (tops.length ? Math.min.apply(null, tops) : 190) - 6;
      var top, bottom, nx = 0, MIN_BAND = 26;
      if (b1b - b1t >= MIN_BAND) { top = b1t; bottom = b1b; }
      else if (b2b - b2t >= MIN_BAND) { top = b2t; bottom = b2b; nx = 0.28; }
      else { behindPortrait(); return; }
      var band = bottom - top;
      /* size the prop from the band it has to live in, so it can never reach the text */
      var rWorld = (0.30 * band) / pxPerWorld;
      var sc = Math.max(0.22, Math.min(1, rWorld / (1.05 * k)));
      o.m.visible = true;
      o.m.scale.setScalar(sc);
      if (o.sh) o.sh.visible = false;
      var targetY = top + band * 0.5;
      var ny = 1 - 2 * (targetY / h);
      o.m.position.set((nx * tan * asp * d + camera.position.x) / k,
                       ((ny * tan * d + camera.position.y) - group.position.y) / k,
                       0.4 / k);
      o.y0 = o.m.position.y;
      o.ph = 0; o.sp = 0.06; o.ax = 0;
      window.__rmBand = { top: Math.round(top), bottom: Math.round(bottom), y: Math.round(targetY), scale: +sc.toFixed(2) };
    }

    /* Arabic reads right to left: the props are mirrored, then any prop that lands
       on the name, the role line or the paragraph is moved off that column. */
    function rtlPlace() {
      if (!rtl || !props.length) return;
      var stageRect = stage.getBoundingClientRect();
      var els = [".hero .eyebrow", ".hero-year", ".hero h1", ".hero .role", ".hero .lede", ".hero-actions", ".hero .social", ".hero .status"].map(function (s) { return document.querySelector(s); }).filter(Boolean);
      if (!els.length) return;
      var boxes = els.map(function (el) {
        var r = el.getBoundingClientRect();
        return { l: r.left - stageRect.left, r: r.right - stageRect.left, t: r.top - stageRect.top, b: r.bottom - stageRect.top };
      });
      var ng = {
        l: Math.min.apply(null, boxes.map(function (b) { return b.l; })) - 14,
        r: Math.max.apply(null, boxes.map(function (b) { return b.r; })) + 14,
        t: Math.min.apply(null, boxes.map(function (b) { return b.t; })) - 14,
        b: Math.max.apply(null, boxes.map(function (b) { return b.b; })) + 14
      };
      var fig = document.querySelector(".portrait-wrap");
      var fr = fig ? fig.getBoundingClientRect() : null;
      var figBox = fr ? { l: fr.left - stageRect.left, r: fr.right - stageRect.left, t: fr.top - stageRect.top, b: fr.bottom - stageRect.top } : null;
      var w = stage.clientWidth || window.innerWidth, h = stage.clientHeight || window.innerHeight;
      var tan = Math.tan(camera.fov * Math.PI / 360), asp = camera.aspect, d = camera.position.z - 0.4, k = group.scale.x;
      function toScreen(p) {
        var ny = (p.y * k + group.position.y) / (tan * d);
        var nx = (p.x * k - camera.position.x) / (tan * asp * d);
        return { x: (nx * 0.5 + 0.5) * w, y: (0.5 - ny * 0.5) * h };
      }
      function toWorld(sx, sy) {
        var nx = (sx / w) * 2 - 1, ny = 1 - (sy / h) * 2;
        return { x: (nx * tan * asp * d + camera.position.x) / k, y: ((ny * tan * d + camera.position.y) - group.position.y) / k };
      }
      var moved = 0;
      props.forEach(function (o) {
        var s = toScreen(o.m.position);
        if (s.x <= ng.l || s.x >= ng.r || s.y <= ng.t || s.y >= ng.b) return;
        moved++;
        var tx = Math.max(26, ng.l - 44), ty = s.y;
        if (figBox && tx > figBox.l - 34 && tx < figBox.r + 34 && ty > figBox.t - 26 && ty < figBox.b + 26) {
          ty = (ty - figBox.t < figBox.b - ty) ? figBox.t - 40 : figBox.b + 40;
        }
        ty = Math.min(Math.max(ty, 96), h - 56);
        var wp = toWorld(tx, ty);
        o.m.position.x = wp.x;
        o.m.position.y = wp.y;
        o.y0 = wp.y;
        o.m.scale.setScalar(0.78);
      });
      window.__rmRtl = { textLeft: Math.round(ng.l), moved: moved };
    }

    /* rebuild every prop from its base position: mirrors for Arabic, falls back
       to the measured phone placement, then keeps the text column clear */
    function layoutProps() {
      rtl = document.documentElement.getAttribute("dir") === "rtl";
      for (var i = 0; i < props.length; i++) {
        var o = props[i], b = o.base;
        o.m.visible = true;
        o.m.scale.setScalar(1);
        if (o.m.material && o.m.material.transparent) {
          o.m.material.transparent = false;
          o.m.material.opacity = 1;
          o.m.material.depthWrite = true;
        }
        o.m.position.set((rtl && !narrow) ? -b[0] : b[0], b[1], b[2]);
        o.y0 = b[1];
        if (o.sh) { o.sh.visible = true; o.sh.position.set(o.m.position.x, b[1] - 1.15, b[2]); }
      }
      if (narrow) phonePlace();
      else if (rtl) rtlPlace();
    }

    function size() {
      var w = stage.clientWidth || window.innerWidth, h = stage.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      var aspect = w / h;
      camera.aspect = aspect;
      /* keep the same world width at every width so the composition holds */
      var halfW = narrow ? 5.2 : 7.4;
      camera.fov = 2 * Math.atan((halfW / aspect) / 10) * 180 / Math.PI;
      camera.updateProjectionMatrix();
      var k = narrow ? 0.5 : 0.92;
      group.scale.setScalar(k);
      group.position.y = 0;
      layoutProps();
    }
    size();
    window.addEventListener("resize", size);

    var clock = 0, sy = 0, camZ = 10;
    function frame() {
      requestAnimationFrame(frame);
      if (document.hidden) return;
      clock += 0.006;
      for (var k = 0; k < props.length; k++) {
        var o = props[k];
        var dy = Math.sin(clock * 0.8 + o.ph) * 0.12;
        o.m.position.y = o.y0 + dy;
        if (o.sh) { o.sh.position.y = o.y0 - 1.15 + dy * 0.3; o.sh.scale.setScalar(1 - dy * 0.5); }
        if (o.ax === 0) o.m.rotation.y += 0.004 + o.sp * 0.01;
        else if (o.ax === 1) { o.m.rotation.x += 0.003; o.m.rotation.y += 0.002; }
        else o.m.rotation.z += 0.003;
      }
      /* scroll dollies the camera through the props */
      var target = 10 - Math.min(sy / (window.innerHeight || 1), 2.4) * 1.35;
      camZ += (target - camZ) * 0.06;
      camera.position.z = camZ;
      camera.position.y = -sy * 0.0009;
      renderer.render(scene, camera);
    }
    window.addEventListener("scroll", function () { sy = window.scrollY || 0; }, { passive: true });
    window.__rm = { scene: scene, camera: camera, renderer: renderer, env: envOK, props: props.length };
    window.__rmStage = { relayout: layoutProps, retheme: tintForTheme };
    if (reduce) { renderer.render(scene, camera); } else { frame(); }


  }).catch(function () { root.classList.add("no3d"); });
})();

/* The tools row: five clay keycaps on a rounded plate, one matte material, the
   same warm key light as the hero. Renders one still frame on reduced motion and
   leaves the plate empty if WebGL is unavailable. */
(function () {
  "use strict";
  var canvas = document.getElementById("tools-scene");
  if (!canvas) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var narrow = window.innerWidth < 760;
  var tiny = window.innerWidth < 640;
  try {
    var probe = document.createElement("canvas");
    if (!(window.WebGLRenderingContext && (probe.getContext("webgl") || probe.getContext("experimental-webgl")))) return;
  } catch (e) { return; }

  /* the keycap row sits far down the page: load three only when it is close */
  var near = new Promise(function (res) {
    if (!("IntersectionObserver" in window)) { res(); return; }
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        if (es[i].isIntersecting) { io.disconnect(); res(); return; }
      }
    }, { rootMargin: "700px 0px" });
    io.observe(canvas);
  });
  near.then(function () {
    return import("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js");
  }).then(function (THREE) {
    var stage = canvas.parentElement;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 2));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(36, 2.5, 0.1, 60);
    if (tiny) { camera.position.set(0, 5.6, 8.2); camera.lookAt(0, -0.3, 0); }
    else { camera.position.set(0, 3.0, 5.5); camera.lookAt(0, -0.05, 0); }

    function tokens() {
      var cs = getComputedStyle(document.documentElement);
      return {
        clay: (cs.getPropertyValue("--mint") || "#35b98b").trim(),
        plate: (cs.getPropertyValue("--bg-2") || "#0e1416").trim(),
        line: (cs.getPropertyValue("--line") || "rgba(255,255,255,.1)").trim()
      };
    }
    var tk = tokens();

    scene.add(new THREE.HemisphereLight(0xf3ece0, 0x0b1113, 1.0));
    var key = new THREE.DirectionalLight(0xfff4e2, 1.45);
    key.position.set(2.2, 4.4, 3.2);
    scene.add(key);
    var rim = new THREE.PointLight(new THREE.Color(tk.clay), 0.9, 12, 2);
    rim.position.set(-2.6, 0.8, 2.4);
    scene.add(rim);

    /* rounded slab: a rounded rect shape, extruded with a bevel */
    function keycap(w, d, h, r) {
      var sh = new THREE.Shape();
      var x = -w / 2, y = -d / 2;
      sh.moveTo(x + r, y);
      sh.lineTo(x + w - r, y); sh.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
      sh.lineTo(x + w, y + d - r); sh.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2);
      sh.lineTo(x + r, y + d); sh.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI);
      sh.lineTo(x, y + r); sh.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
      var g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3, curveSegments: 10 });
      g.rotateX(-Math.PI / 2);
      return g;
    }

    var clay = new THREE.MeshStandardMaterial({ color: new THREE.Color(tk.clay), roughness: 0.92, metalness: 0.02 });
    var plateMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(tk.plate), roughness: 0.96, metalness: 0.0 });

    var plate = new THREE.Mesh(tiny ? keycap(5.6, 4.2, 0.18, 0.44) : keycap(6.9, 2.35, 0.18, 0.48), plateMat);
    plate.position.set(0, -0.28, 0);
    scene.add(plate);

    var caps = [];
    /* one tile per tool: its own brand colour, its mark printed on the face,
       the same matte material and warm key light as the rest of the scene */
    var TOOLS = [
      { mark: "HTML5", ink: "#ffffff", colour: 0xe34f26 },
      { mark: "CSS3",  ink: "#ffffff", colour: 0x264de4 },
      { mark: "JS",    ink: "#1b1b1b", colour: 0xf0db4f },
      { mark: "React", ink: "#0b1113", colour: 0x61dafb },
      { mark: "Excel", ink: "#ffffff", colour: 0x217346 }
    ];
    /* on phone widths all five keycaps stay, in two rows, so every mark is
       readable without the row overflowing a 360px screen */
    var CAPW = tiny ? 1.45 : 1.06;
    var CAPD = tiny ? 0.42 : 0.34;
    var FACE = tiny ? 1.25 : 0.92;
    var CAPY = 0.02;
    var FACEY = CAPY + CAPD + 0.06;
    var N = TOOLS.length, gap = tiny ? 1.7 : 1.26;
    for (var i = 0; i < N; i++) {
      var t = TOOLS[i];
      var capMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(t.colour), roughness: 0.9, metalness: 0.02 });
      var cap = new THREE.Mesh(keycap(CAPW, CAPW, CAPD, tiny ? 0.26 : 0.17), capMat);
      var x = (i - (N - 1) / 2) * gap, z = 0;
      if (tiny) {
        if (i < 3) { x = (i - 1) * gap; z = -1.0; }
        else { x = (i - 3 - 0.5) * gap; z = 1.0; }
      }

      var cv = document.createElement("canvas");
      cv.width = cv.height = 256;
      var ctx = cv.getContext("2d");
      ctx.clearRect(0, 0, 256, 256);
      ctx.fillStyle = t.ink;
      var FONT = "'IBM Plex Mono', ui-monospace, monospace";
      var fs = t.mark.length > 3 ? 62 : 96;
      ctx.font = "700 " + fs + "px " + FONT;
      var tw = ctx.measureText(t.mark).width;
      if (tw > 218) { fs = Math.floor(fs * 218 / tw); ctx.font = "700 " + fs + "px " + FONT; }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.mark, 128, 134);
      var tex = new THREE.CanvasTexture(cv);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

      var face = new THREE.Mesh(
        new THREE.PlaneGeometry(FACE, FACE),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide })
      );
      face.rotation.x = -Math.PI / 2;
      face.renderOrder = 3;
      face.position.set(x, FACEY, z);
      scene.add(face);

      cap.position.set(x, CAPY, z);
      cap.rotation.x = -0.2;
      face.rotation.z = 0;
      scene.add(cap);
      caps.push({ cap: cap, face: face, phase: i * 0.7 });
    }
    function size() {
      var w = stage.clientWidth || 600, hh = stage.clientHeight || 240;
      renderer.setSize(w, hh, false);
      camera.aspect = w / hh;
      camera.updateProjectionMatrix();
    }
    size();
    window.addEventListener("resize", size);

    var tx = 0, px = 0;
    window.addEventListener("pointermove", function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 0.4;
    }, { passive: true });

    var visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(stage);
    }

    var clock = 0;
    function frame() {
      requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      clock += 0.008;
      px += (tx - px) * 0.05;
      camera.position.x = px;
      camera.lookAt(0, -0.05, 0);
      for (var k = 0; k < caps.length; k++) {
        var o = caps[k], dy = Math.sin(clock * 1.2 + o.phase) * 0.035;
        o.cap.position.y = CAPY + dy;
        o.cap.rotation.y = Math.sin(clock * 0.6 + k * 0.9) * 0.08;
        o.face.position.y = FACEY + dy;
      }
      renderer.render(scene, camera);
    }
    if (reduce) { renderer.render(scene, camera); } else { frame(); }

    window.__rmTools = {
      retheme: function () {
        var t = tokens();
        clay.color.set(t.clay);
        plateMat.color.set(t.plate);
        rim.color.set(t.clay);
        renderer.render(scene, camera);
      }
    };
  }).catch(function () {});
})();

/* ---- 3D in the sections ---- */
  (function () {
    "use strict";
    var card = document.querySelector(".connect-card");
    var fine = window.matchMedia("(pointer: fine)").matches;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (card && fine && !reduce) {
      var tX = 0, tY = 0, x = 0, y = 0, run = false;
      function tick() {
        x += (tX - x) * 0.12; y += (tY - y) * 0.12;
        card.style.transform = "perspective(700px) rotateX(" + y.toFixed(2) + "deg) rotateY(" + x.toFixed(2) + "deg) translateZ(0)";
        if (Math.abs(tX - x) > 0.02 || Math.abs(tY - y) > 0.02) requestAnimationFrame(tick); else run = false;
      }
      window.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) return;
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        tX = Math.max(-7, Math.min(7, (e.clientX - cx) / 26));
        tY = Math.max(-6, Math.min(6, -(e.clientY - cy) / 26));
        if (!run) { run = true; requestAnimationFrame(tick); }
      }, { passive: true });
    }

    var shots = [].slice.call(document.querySelectorAll(".project .card-visual"));
    var toolsCv = document.getElementById("tools-scene");
    function parallax() {
      if (reduce) return;
      var vh = innerHeight;
      shots.forEach(function (el, i) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) return;
        var k = (r.top + r.height / 2 - vh / 2) / vh;
        var dir = i % 2 ? -1 : 1;
        el.style.transform = "perspective(900px) rotateY(" + (dir * 7).toFixed(2) + "deg) rotateX(" + (-k * 5).toFixed(2) + "deg) translate3d(0," + (k * 18 * dir).toFixed(1) + "px,0)";
      });
      if (toolsCv) {
        var tr = toolsCv.getBoundingClientRect();
        if (tr.bottom > -160 && tr.top < vh + 160) {
          var kk = (tr.top + tr.height / 2 - vh / 2) / vh;
          toolsCv.style.transform = "perspective(1000px) rotateX(" + (6 + kk * 9).toFixed(2) + "deg) translate3d(0," + (kk * 26).toFixed(1) + "px,0)";
        }
      }
    }
    window.addEventListener("scroll", parallax, { passive: true });
    window.addEventListener("resize", parallax);
    parallax();
  })();

/* ---- the written name: per-letter reveal in the brand face, with an ink bloom
   and a brush cursor. No mask, no font swap, nothing that can fail silently. ---- */
(function () {
  "use strict";
  var h1 = document.querySelector(".hero h1");
  if (!h1) return;
  var ink = h1.querySelector(".ink");
  if (ink) ink.remove();
  var wms = [].slice.call(h1.querySelectorAll(".wm"));
  if (!wms.length) return;
  h1.setAttribute("aria-label", wms.map(function (w) { return w.textContent.trim(); }).join(" "));
  if (document.documentElement.getAttribute("lang") === "ar") {
    /* Arabic letters join: animate whole words, never per character */
    var arWords = [];
    wms.forEach(function (w, wi) {
      var txt = w.textContent.trim();
      w.textContent = "";
      var word = document.createElement("span");
      word.className = "word word--ar";
      word.textContent = txt;
      word.setAttribute("aria-hidden", "true");
      if (wi < wms.length - 1) {
        w.insertAdjacentText("afterend", "\u00A0");
      }
      w.appendChild(word);
      arWords.push(word);
    });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      h1.classList.remove("name-drop");
      h1.classList.add("written", "name-done");
      return;
    }
    setTimeout(function () {
      h1.classList.remove("name-drop");
      h1.classList.add("written", "name-done");
    }, 2100);
    return;
  }
  var letters = [];
  wms.forEach(function (w) {
    var txt = w.textContent;
    w.textContent = "";
    txt.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { w.appendChild(document.createTextNode(" ")); return; }
      var word = document.createElement("span");
      word.className = "word";
      for (var i = 0; i < part.length; i++) {
        var ch = document.createElement("span");
        ch.className = "ch";
        ch.textContent = part[i];
        word.appendChild(ch);
        letters.push(ch);
      }
      w.appendChild(word);
    });
  });
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    h1.classList.remove("name-drop");
    h1.classList.add("written", "name-done");
    return;
  }
  /* the name drops into place from behind its own top edge, one pass, two lines
     staggered; the class comes off at the end so nothing stays clipped */
  setTimeout(function () {
    h1.classList.remove("name-drop");
    h1.classList.add("written", "name-done");
  }, 2100);
})();

/* ---- interaction layer: magnetic CTAs, card tilt, portrait parallax, prop lean,
   counters that draw in on entry. All of it off on touch and reduced motion. ---- */
(function () {
  "use strict";
  if (!window.matchMedia("(pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  /* magnetic hero buttons */
  [].forEach.call(document.querySelectorAll(".hero-actions a"), function (el) {
    var tx = 0, ty = 0, x = 0, y = 0, running = false;
    function tick() {
      x += (tx - x) * 0.18; y += (ty - y) * 0.18;
      el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
      if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) requestAnimationFrame(tick);
      else { el.style.transform = ""; running = false; }
    }
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      tx = (e.clientX - (r.left + r.width / 2)) * 0.22;
      ty = (e.clientY - (r.top + r.height / 2)) * 0.28;
      if (!running) { running = true; requestAnimationFrame(tick); }
    });
    el.addEventListener("pointerleave", function () {
      tx = 0; ty = 0;
      if (!running) { running = true; requestAnimationFrame(tick); }
    });
  });

  /* cards and pills: a degree or two of tilt that follows the pointer */
  [].forEach.call(document.querySelectorAll(".card, .project, .contact-list li"), function (el) {
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      var nx = (e.clientX - (r.left + r.width / 2)) / r.width;
      var ny = (e.clientY - (r.top + r.height / 2)) / r.height;
      el.style.transform = "perspective(800px) rotateY(" + (nx * 2.4).toFixed(2) + "deg) rotateX(" + (-ny * 2.2).toFixed(2) + "deg) translateY(-3px)";
    });
    el.addEventListener("pointerleave", function () { el.style.transform = ""; });
  });

  /* the portrait leans against the pointer, and the props lean away from it */
  var shot = document.querySelector(".portrait-wrap img");
  var group = null, lean = 0, leanTarget = 0, leanRun = false;
  function leanTick() {
    lean += (leanTarget - lean) * 0.06;
    if (group) group.rotation.y = lean;
    if (Math.abs(leanTarget - lean) > 0.0004) requestAnimationFrame(leanTick); else leanRun = false;
  }
  window.addEventListener("pointermove", function (e) {
    var nx = (e.clientX / window.innerWidth - 0.5);
    var ny = (e.clientY / window.innerHeight - 0.5);
    if (shot) shot.style.transform = "translate3d(" + (nx * 10).toFixed(1) + "px," + (ny * 7).toFixed(1) + "px,0) scale(1.02)";
    if (!group && window.__rm) group = window.__rm.scene.children.find(function (c) { return c.isGroup; });
    leanTarget = nx * 0.16;
    if (group && !leanRun) { leanRun = true; requestAnimationFrame(leanTick); }
  }, { passive: true });

  /* numbers count in when their block enters */
  var counters = [].slice.call(document.querySelectorAll(".wf-n"));
  function countUp(el) {
    var raw = el.textContent.trim();
    var n = parseInt(raw, 10);
    if (!isFinite(n)) return;
    var pad = raw.length, t0 = performance.now(), dur = 720;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(n * eased)).padStart(pad, "0");
      if (k < 1) requestAnimationFrame(step); else el.textContent = raw;
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        countUp(en.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { io.observe(el); });
  }
})();

/* v7 motion pass: Lenis smooth scroll, the mask reveal on the section headings,
   and the pointer tilt on the project cards. All of it is gated on
   prefers-reduced-motion, and the tilt only runs on pointer devices. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 1. mask reveal, one clean slide per heading, never replayed ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    var heads = [].slice.call(document.querySelectorAll(".orig h2, #about h2"));
    var masked = [];
    for (var i = 0; i < heads.length; i++) {
      var h = heads[i];
      if (!h.textContent.replace(/\s+/g, "")) continue;
      if (h.querySelector(".mask-line")) continue;
      var box = document.createElement("span");
      box.className = "mask-h";
      var line = document.createElement("span");
      line.className = "mask-line";
      while (h.firstChild) line.appendChild(h.firstChild);
      box.appendChild(line);
      h.appendChild(box);
      h.classList.remove("reveal-on-scroll");
      h.classList.remove("is-visible");
      masked.push(box);
    }
    var mIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        mIO.unobserve(en.target);
      });
    }, { threshold: 0.25, rootMargin: "0px 0px -6% 0px" });
    masked.forEach(function (el) { mIO.observe(el); });
  }

  /* ---------- 2. Lenis: weight on wheel and touch, anchors still land right ---------- */
  var lenis = null;
  if (!reduce && typeof window.Lenis === "function") {
    try {
      lenis = new window.Lenis({
        duration: 1.05,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 0.9,
        touchMultiplier: 1.6
      });
      var tick = function (time) { lenis.raf(time); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    } catch (e) { lenis = null; }
  }

  function headerOffset() { return window.innerWidth <= 720 ? 92 : 104; }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var hash = a.getAttribute("href");
    if (!hash || hash.length < 2) return;
    var target = document.querySelector(hash);
    if (!target) return;
    if (!lenis) return;                    /* native smooth scroll + scroll-margin handles it */
    e.preventDefault();
    lenis.scrollTo(target, { offset: -headerOffset(), duration: 1.2 });
    if (history.replaceState) history.replaceState(null, "", hash);
    var nav = document.querySelector(".site-nav");
    if (nav && nav.classList.contains("is-open")) nav.classList.remove("is-open");
  });

  /* ---------- 3. project card tilt ---------- */
  if (fine && !reduce) {
    var cards = [].slice.call(document.querySelectorAll(".project-card"));
    cards.forEach(function (card) {
      var tx = 0, ty = 0, cx = 0, cy = 0, running = false;
      function frame() {
        cx += (tx - cx) * 0.16;
        cy += (ty - cy) * 0.16;
        if (Math.abs(tx - cx) < 0.02 && Math.abs(ty - cy) < 0.02) {
          cx = tx; cy = ty;
          card.style.transform = (tx === 0 && ty === 0) ? "" :
            "perspective(1100px) rotateX(" + cx.toFixed(2) + "deg) rotateY(" + cy.toFixed(2) + "deg)";
          running = false;
          return;
        }
        card.style.transform = "perspective(1100px) rotateX(" + cx.toFixed(2) + "deg) rotateY(" + cy.toFixed(2) + "deg)";
        requestAnimationFrame(frame);
      }
      card.addEventListener("pointermove", function (e) {
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        ty = Math.max(-4.5, Math.min(4.5, px * 6));
        tx = Math.max(-3.5, Math.min(3.5, -py * 5));
        if (!running) { running = true; requestAnimationFrame(frame); }
      }, { passive: true });
      card.addEventListener("pointerleave", function () {
        tx = 0; ty = 0;
        if (!running) { running = true; requestAnimationFrame(frame); }
      });
    });
  }
})();

/* ---------- the skills block: numbers, rings and bars fill together, every visit ---------- */
(function () {
  "use strict";
  var skills = document.getElementById("skills");
  if (!skills) return;

  var CIRC = 502;      /* matches the stroke-dasharray on .path-N */
  var DUR = 1400;      /* inside the 1.2-1.6s the brief asks for */
  var SHOW_AT = 0.3;   /* don't start while the block is only just peeking in */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function collect(root, sel, labelSel, pathSel, fillSel) {
    return [].map.call(root.querySelectorAll(sel), function (el) {
      var label = el.querySelector(labelSel);
      if (!label) return null;
      var raw = label.getAttribute("data-target");
      if (raw === null) {
        raw = String(parseInt(label.textContent, 10) || 0);
        label.setAttribute("data-target", raw);
      }
      return {
        label: label,
        path: pathSel ? el.querySelector(pathSel) : null,
        fill: fillSel ? el.querySelector(fillSel) : null,
        value: parseInt(raw, 10) || 0
      };
    }).filter(Boolean);
  }

  var groups = [];
  var rings = skills.querySelector(".radial-bars");
  if (rings) groups.push({ root: rings, items: collect(rings, ".radial-bar", ".percentage", ".path", null) });
  var bars = skills.querySelector(".Technical-bars");
  if (bars) groups.push({ root: bars, items: collect(bars, ".bar", ".pct", null, ".progress-line span") });

  function setValue(item, v) {
    item.label.textContent = v + "%";
    if (item.path) item.path.style.strokeDashoffset = String(CIRC * (1 - v / 100));
    if (item.fill) item.fill.style.transform = "scaleX(" + (item.value ? v / item.value : 1) + ")";
  }
  function finish(group) { group.items.forEach(function (item) { setValue(item, item.value); }); }
  function zero(group) { group.items.forEach(function (item) { setValue(item, 0); }); }

  if (reduce) { groups.forEach(finish); return; }
  groups.forEach(zero);

  function run(group) {
    if (group.raf) cancelAnimationFrame(group.raf);
    var t0 = performance.now();
    function frame(now) {
      var k = Math.min(1, Math.max(0, (now - t0) / DUR));
      var e = 1 - Math.pow(1 - k, 3);
      group.items.forEach(function (item) { setValue(item, Math.round(item.value * e)); });
      if (k < 1) group.raf = requestAnimationFrame(frame); else { group.raf = 0; finish(group); }
    }
    group.raf = requestAnimationFrame(frame);
  }

  if (!("IntersectionObserver" in window)) { groups.forEach(finish); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var group = null;
      for (var i = 0; i < groups.length; i++) if (groups[i].root === en.target) group = groups[i];
      if (!group) return;
      if (en.intersectionRatio >= SHOW_AT) {
        if (!group.on) { group.on = true; run(group); }
      } else if (en.intersectionRatio === 0 && group.on) {
        /* gone from view: put it back to zero quietly, ready for the next visit */
        group.on = false;
        if (group.raf) { cancelAnimationFrame(group.raf); group.raf = 0; }
        zero(group);
      }
    });
  }, { threshold: [0, SHOW_AT] });
  groups.forEach(function (g) { io.observe(g.root); });
})();

/* ---------- our own little birds: they fly in, perch, chirp and leave ---------- */
(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var SVG = [
    '<svg viewBox="0 0 40 34" focusable="false" aria-hidden="true">',
    '<defs><clipPath id="birdBody"><path d="M10.2 20.6c1.2-4.2 5.2-7.2 10.4-7.6 3.8-.3 6.8 1.2 8 3.6 1.4 2.8.2 6.8-3.4 9-4.2 2.6-10.6 1.8-13.6-1.2-1.2-1.2-1.8-2.6-1.4-3.8z"/></clipPath></defs>',
    '<path class="b-tail" d="M11.4 19.4 3.6 15.4c-.6-.4-1 .2-.8 1l1.8 6.2c.2.8 1 1.2 1.8 1l5.2-1.6z"/>',
    '<path class="b-body" d="M10.2 20.6c1.2-4.2 5.2-7.2 10.4-7.6 3.8-.3 6.8 1.2 8 3.6 1.4 2.8.2 6.8-3.4 9-4.2 2.6-10.6 1.8-13.6-1.2-1.2-1.2-1.8-2.6-1.4-3.8z"/>',
    '<g clip-path="url(#birdBody)">',
    '<ellipse class="b-pale" cx="24.4" cy="25.4" rx="9" ry="5.4"/>',
    '<ellipse class="b-shade" cx="17.6" cy="12.4" rx="10" ry="4.4"/>',
    '</g>',
    '<circle class="b-head" cx="29.6" cy="12.4" r="5.2"/>',
    '<path class="b-beak" d="M34.4 11.2 39.2 12.9 34.4 14.6z"/>',
    '<circle class="b-eye" cx="30.8" cy="11.4" r="1.4"/>',
    '<circle class="b-glint" cx="31.2" cy="10.9" r="0.42"/>',
    '<path class="b-wing" d="M13.6 18.4c2.8-2.4 7.8-2.6 11-.4-.2 3.6-4.2 6-8.2 5.2-2-.4-3.2-2.4-2.8-4.8z"/>',
    '<path class="b-feather" d="M16 19.4c2-1 4.6-1 6.6 0M16.6 21.2c1.8-.8 4-.8 5.6 0"/>',
    '<path class="b-legs" d="M18.6 26.8v3.6M22 26.8v3.6"/>',
    '<path class="b-legs" d="M18.6 30.6l-1.8 1.4M18.6 30.6l1.6 1.4M22 30.6l-1.8 1.4M22 30.6l1.8 1.4"/>',
    "</svg>"
  ].join("");

  var layer = document.createElement("div");
  layer.className = "bird-layer";
  layer.setAttribute("aria-hidden", "true");
  hero.appendChild(layer);

  /* ---- the chirps: short cheep / chip / trill, made in the browser ---- */
  var actx = null, unlocked = false;
  function ac() {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!actx) actx = new C();
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    var a = ac();
    if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    g.gain.value = 0.0001;
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + 0.02);
    /* the first flock lands before the visitor touches anything, so give the
       gesture itself one real chirp: that is the moment the birdsong starts */
    window.setTimeout(chirp, 160);
  }
  ["pointerdown", "keydown", "touchstart", "wheel"].forEach(function (ev) {
    window.addEventListener(ev, unlock, { once: true, passive: true });
  });

  var VOICES = {
    cheep: [[0, 3200, 4600, 3600, 0.07, 1]],
    chip: [[0, 4700, 5400, 4900, 0.03, 0.9], [0.09, 4800, 5500, 5000, 0.03, 0.8]],
    trill: [[0, 4400, 5000, 4500, 0.05, 1], [0.06, 4200, 4900, 4400, 0.05, 0.9], [0.12, 4000, 4800, 4300, 0.05, 0.8], [0.18, 3900, 4700, 4200, 0.05, 0.7]],
    chirrup: [[0, 2800, 4900, 3900, 0.06, 1], [0.1, 3400, 4200, 3300, 0.07, 0.8]]
  };
  function chirp() {
    if (!unlocked) return;
    var a = ac();
    if (!a) return;
    var names = Object.keys(VOICES);
    var notes = VOICES[names[Math.floor(Math.random() * names.length)]];
    var t0 = a.currentTime + 0.02;
    var master = a.createGain();
    master.gain.value = 0.18;
    master.connect(a.destination);
    notes.forEach(function (n) {
      var t = t0 + n[0];
      var o = a.createOscillator(), g = a.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(n[1], t);
      o.frequency.exponentialRampToValueAtTime(n[2], t + n[4] * 0.4);
      o.frequency.exponentialRampToValueAtTime(n[3], t + n[4]);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(n[5], t + 0.006);
      g.gain.setValueAtTime(n[5], t + n[4] * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n[4]);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + n[4] + 0.03);
    });
  }

  /* ---- where a bird may stand: the top or bottom edge of the photo, and the
     far corner of the name. never over his face, never over text. ---- */
  function spots() {
    var out = [];
    var h = hero.getBoundingClientRect();
    var pic = hero.querySelector(".portrait img");
    var h1 = hero.querySelector("h1");

    /* 1. on top of the capital R of his name */
    if (h1) {
      var span = h1.querySelector(".wm");
      var node = null;
      if (span) {
        var walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT, null, false);
        while ((node = walker.nextNode())) {
          if (node.nodeValue && node.nodeValue.trim()) break;
          node = null;
        }
      }
      if (node) {
        var i0 = node.nodeValue.search(/\S/);
        if (i0 >= 0) {
          var range = document.createRange();
          range.setStart(node, i0);
          range.setEnd(node, i0 + 1);
          var rr = range.getBoundingClientRect();
          if (rr.width) {
            out.push({
              x: rr.left - h.left + rr.width * 0.42,
              y: rr.top - h.top + rr.height * 0.213,
              t: -4,
              key: "R"
            });
          }
        }
      }
    }

    if (pic) {
      var r = pic.getBoundingClientRect();
      /* 2. his shoulder */
      out.push({ x: r.left - h.left + r.width * 0.315, y: r.top - h.top + r.height * 0.455, t: -9, key: "shoulder" });
      /* 3. the back of his hand on the railing */
      out.push({ x: r.left - h.left + r.width * 0.68, y: r.top - h.top + r.height * 0.855, t: -6, key: "hand" });
    }
    return out;
  }

  var live = 0;
  var busy = [];

  function bez(p0, p1, p2, p3, t) {
    var u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  }

  /* wing beat: speeds up through the cruise, a short glide, then slow wide
     beats that flare open as the bird settles onto the perch */
  function wingBeats(dur, from, to) {
    var GA = 0.58, GB = 0.82;
    var frames = [{ offset: 0, transform: "rotate(" + from + "deg)" }];
    var last = 0, t = 0, phase = 0, up = false;
    var step = 1 / 90;
    while (t < GA) {
      t += step;
      phase += step * (4.0 + 2.6 * Math.sin(Math.PI * Math.min(1, t / GA)));
      if (phase >= 0.5) {
        phase -= 0.5;
        up = !up;
        var ang = up ? -24 : 16;
        if (t - last > 0.012) {
          frames.push({ offset: t, transform: "rotate(" + ang + "deg)" });
          last = t;
        }
      }
    }
    frames.push({ offset: GA, transform: "rotate(-12deg)" });
    frames.push({ offset: GB, transform: "rotate(-9deg)" });
    last = GB;
    t = GB;
    phase = 0;
    while (t < 0.995) {
      t += step;
      phase += step * 1.9;
      if (phase >= 0.5) {
        phase -= 0.5;
        up = !up;
        var a2 = up ? -19 : 8;
        if (t - last > 0.012) {
          frames.push({ offset: Math.min(0.995, t), transform: "rotate(" + a2 + "deg)" });
          last = t;
        }
      }
    }
    frames.push({ offset: 1, transform: "rotate(" + to + "deg)" });
    return frames;
  }

  /* on a phone the two birds that land on his photo come in from opposite
     sides, so both arrivals are visible: the shoulder bird from the left,
     the bird on his hand from the right. wider screens keep the random side. */
  function entrySide(spot) {
    if (window.innerWidth > 720) return 0;
    return spot.key === "hand" ? -1 : 1;
  }

  function fly(spot, group, side) {
    if (live >= 3 || !spot) return;
    if (busy.some(function (q) { return q.key === spot.key; })) return;
    busy.push(spot);
    var w = hero.clientWidth;
    var dir = side || (Math.random() < 0.5 ? 1 : -1);
    var startX = dir === 1 ? -60 : w + 60;
    var startY = 60 + Math.random() * 160;
    var pic = hero.querySelector(".portrait img");
    var pw = pic ? pic.getBoundingClientRect().width : 380;
    var bw = Math.max(17, Math.min(30, Math.round(pw * 0.072)));
    var bh = Math.round(bw * 0.9);
    var px = Math.round(spot.x - bw / 2);
    var py = Math.round(spot.y - bh + 2);
    var tilt = spot.t || -9;
    var dur = 5800 + Math.random() * 1800;

    var b = document.createElement("span");
    b.className = "bird is-flying";
    b.style.width = bw + "px";
    b.style.height = bh + "px";
    b.style.setProperty("--flip", px > startX ? "1" : "-1");
    b.innerHTML = '<span class="bird-inner">' + SVG + "</span>";
    layer.appendChild(b);
    live++;

    /* a real approach: he comes in level, banks down in a long curve and
       flares just before the perch instead of dropping onto it */
    var c1x = startX + (px - startX) * 0.34;
    var c1y = startY + (py - startY) * 0.42 - 36;
    var c2x = px - dir * (bw * 2.8);
    var c2y = py - 52;
    var offs = [0, 0.10, 0.22, 0.35, 0.49, 0.63, 0.76, 0.86, 0.94, 1];
    var tp   = [0, 0.14, 0.29, 0.45, 0.61, 0.75, 0.86, 0.93, 0.968, 1];
    var kf = offs.map(function (o, i) {
      var t = tp[i];
      var x = bez(startX, c1x, c2x, px, t);
      var y = bez(startY, c1y, c2y, py, t);
      var t2 = Math.min(1, t + 0.025);
      var ang = Math.atan2(bez(startY, c1y, c2y, py, t2) - y, bez(startX, c1x, c2x, px, t2) - x) * 57.3 * 0.34;
      ang = Math.max(-15, Math.min(15, ang));
      if (i === 8) ang = tilt - 4;
      if (i === 9) ang = tilt;
      return { offset: o, transform: "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0) rotate(" + ang.toFixed(1) + "deg)" };
    });
    var go = b.animate(kf, { duration: dur, easing: "linear", fill: "forwards" });

    var wing = b.querySelector(".b-wing");
    if (wing) wing.animate(wingBeats(dur, -22, 3), { duration: dur, easing: "linear" });

    function leave() {
      b.classList.remove("is-perched");
      b.classList.add("is-flying", "is-leaving");
      var awayX = px + (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 160);
      var awayY = py - 150 - Math.random() * 90;
      b.style.setProperty("--flip", awayX > px ? "1" : "-1");
      var off = b.animate([
        { transform: "translate3d(" + px + "px," + py + "px,0) rotate(" + tilt + "deg)" },
        { transform: "translate3d(" + Math.round(px + (awayX - px) * 0.3) + "px," + Math.round(py - 22) + "px,0) rotate(-9deg)", offset: 0.28 },
        { transform: "translate3d(" + Math.round(awayX) + "px," + Math.round(awayY) + "px,0) rotate(-3deg)" }
      ], { duration: 3900, easing: "ease-in", fill: "forwards" });
      off.onfinish = function () {
        b.remove();
        live--;
        var i = busy.indexOf(spot);
        if (i >= 0) busy.splice(i, 1);
      };
    }

    group.leave.push(leave);

    go.onfinish = function () {
      b.classList.remove("is-flying");
      b.classList.add("is-perched");
      var inner = b.querySelector(".bird-inner");
      if (inner) {
        inner.animate([
          { transform: "translateY(-3px) scaleY(1.04)" },
          { transform: "translateY(1px) scaleY(.97)" },
          { transform: "translateY(0) scaleY(1)" }
        ], { duration: 460, easing: "ease-out" });
      }
      chirp();
      group.perched++;
      if (group.perched >= group.total) startHold(group);
    };
  }

  /* the two birds on his shoulder and his hand only come down once the visitor
     scrolls: the landing is gated on scroll, one time, never re-triggered */
  var unlocked = false;
  var scrollArmed = false;
  var pending = null;

  function releaseGroup(group) {
    if (group.dead) return;
    group.dead = true;
    group.timer = 1;
    group.leave.forEach(function (fn, i) { window.setTimeout(fn, i * 220); });
  }

  function armSafety(group, ms) {
    if (group.safety) window.clearTimeout(group.safety);
    group.safety = window.setTimeout(function () {
      if (!group.dead && group.perched < group.total) releaseGroup(group);
    }, ms);
  }

  /* the flock holds together only once every perch in the group is taken, and
     never while the shoulder/hand pair is still waiting for the scroll */
  function startHold(group) {
    if (group.dead || group.timer || group.gated) return;
    group.timer = window.setTimeout(function () {
      group.leave.forEach(function (fn, i) { window.setTimeout(fn, i * 220); });
    }, 6500);
  }

  function armScroll() {
    if (scrollArmed || unlocked) return;
    scrollArmed = true;
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (y < 40) return;
    unlocked = true;
    window.removeEventListener("scroll", onScroll);
    if (pending && !pending.group.dead) {
      var p = pending;
      pending = null;
      p.group.gated = false;
      p.group.total = 1 + p.rest.length;
      armSafety(p.group, 16000);
      p.rest.forEach(function (spot, i) {
        window.setTimeout(function () { fly(spot, p.group, entrySide(spot)); }, 220 + i * 700);
      });
    } else {
      pending = null;
    }
  }

  /* a flock settles on the R at once; the other two wait for a scroll */
  function flock() {
    var list = spots();
    if (list.length < 3) {
      window.setTimeout(flock, 700);
      return;
    }
    var group = { perched: 0, total: 1, leave: [], timer: null, dead: false, gated: !unlocked, safety: null };
    /* safety: never strand a bird if one landing animation is interrupted */
    armSafety(group, 14000);
    fly(list[0], group);
    var rest = list.slice(1);
    if (unlocked) {
      group.total = 1 + rest.length;
      armSafety(group, 16000);
      rest.forEach(function (spot, i) {
        window.setTimeout(function () { fly(spot, group, entrySide(spot)); }, 700 * (i + 1));
      });
    } else {
      pending = { group: group, rest: rest };
      armScroll();
    }
  }
  function schedule() {
    window.setTimeout(function () { flock(); schedule(); }, 12000 + Math.random() * 6000);
  }
  /* the first flock comes as soon as the hero is up, once the display font is
     ready so the perch on the R is measured against the real letter */
  var started = false;
  function start() {
    if (started) return;
    started = true;
    window.setTimeout(function () { flock(); schedule(); }, 260 + Math.random() * 220);
  }
  /* wait for the name to finish landing before measuring the R: the wordmark is
     mid-transform while it drops, and a perch taken then would be wrong */
  function whenNameLanded() {
    var h1 = hero.querySelector("h1");
    var t0 = Date.now();
    (function poll() {
      var done = !h1 || h1.classList.contains("name-done") || Date.now() - t0 > 2600;
      if (done) { window.setTimeout(start, 140); return; }
      window.setTimeout(poll, 120);
    })();
  }
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(whenNameLanded);
    window.setTimeout(whenNameLanded, 900);
  } else {
    whenNameLanded();
  }
})();

/* ---------- the price line: one place for the number ---------- */
(function () {
  "use strict";
  /* PRICE_FROM — the single place the price goes once Rabea gives it.
     Empty now, so the line keeps its neutral wording and nothing else shows.
     When he answers, put the exact wording here, e.g. "From EGP 2,500". */
  var PRICE_FROM = "";
  if (!PRICE_FROM) return;
  var el = document.getElementById("price-num");
  if (!el) return;
  el.textContent = PRICE_FROM;
  el.hidden = false;
})();

/* ---------- footer year ---------- */
(function () {
  "use strict";
  var el = document.getElementById("foot-year");
  if (el) el.textContent = String(new Date().getFullYear());
})();

/* ---------- the contact message builder ---------- */
/* it writes a message; it never sends one and never claims to */
(function () {
  "use strict";
  var form = document.getElementById("msg-build");
  if (!form) return;
  var nameEl = document.getElementById("mb-name");
  var reachEl = document.getElementById("mb-reach");
  var needEl = document.getElementById("mb-need");
  var status = document.getElementById("mb-status");
  var out = document.getElementById("mb-out");
  var copyBtn = document.getElementById("mb-copy");
  var waLink = document.getElementById("mb-wa");
  var ADDR = "rabehabo321@gmail.com";
  var WA = "201002912381";
  var T = {
    en: {
      subject: "Message from your portfolio",
      greet: "Hi Rabea,",
      name: "Name", reach: "Reach", need: "What I need",
      invalid: "Fill in all three fields first: your name, how to reach you, and what you need.",
      ready: "Your message is ready in your mail app. Press send there. If nothing opened, copy it below or send it on WhatsApp.",
      copied: "Copied. Paste it wherever you like."
    },
    ar: {
      subject: "رسالة من البورتفوليو",
      greet: "مساء الخير ربيع،",
      name: "الاسم", reach: "طريقة التواصل", need: "محتاج إيه",
      invalid: "املا التلات خانات الأول: اسمك، طريقة التواصل، ومحتاج إيه.",
      ready: "رسالتك جاهزة في تطبيق الإيميل. دوس إرسال هناك. ولو مفتحش حاجة، انسخها من تحت أو ابعتها على واتساب.",
      copied: "اتنسخت. الصقها في أي مكان تحبه."
    }
  };
  function lang() { return document.documentElement.lang === "ar" ? "ar" : "en"; }
  function compose() {
    var t = T[lang()];
    return t.greet + "\n\n" + t.name + ": " + nameEl.value.trim() +
           "\n" + t.reach + ": " + reachEl.value.trim() +
           "\n" + t.need + ": " + needEl.value.trim();
  }
  function mailHref(text) {
    return "mailto:" + ADDR + "?subject=" + encodeURIComponent(T[lang()].subject) +
           "&body=" + encodeURIComponent(text);
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = T[lang()];
    if (!nameEl.value.trim() || !reachEl.value.trim() || !needEl.value.trim()) {
      status.textContent = t.invalid;
      status.className = "mb-status is-warn";
      return;
    }
    var text = compose();
    out.textContent = text;
    out.hidden = false;
    copyBtn.hidden = false;
    waLink.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(text);
    waLink.hidden = false;
    status.textContent = t.ready;
    status.className = "mb-status is-ok";
    try { window.location.href = mailHref(text); } catch (err) {}
  });
  copyBtn.addEventListener("click", function () {
    var text = out.textContent;
    var done = function () {
      status.textContent = T[lang()].copied;
      status.className = "mb-status is-ok";
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else { fallbackCopy(text, done); }
  });
  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (err) {}
    document.body.removeChild(ta);
  }
})();
