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
    en: ["Full Stack Developer", "Front-End Developer", "Back-End Developer"],
    ar: ["مطوّر Full Stack", "مطوّر Front-End", "مطوّر Back-End"]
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
      if (!deleting && pos >= word.length) { deleting = true; delay = 1600; }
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

  /* ---------- the floating WhatsApp button steps aside for the footer ---------- */
  var fab = document.querySelector(".wa-fab");
  var foot = document.querySelector(".o-foot");
  if (fab && foot && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { fab.classList.toggle("is-hidden", e.isIntersecting); });
    }, { threshold: 0.12 }).observe(foot);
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

  Promise.all([
    import("three"),
    import("three/addons/environments/RoomEnvironment.js").catch(function () { return null; })
  ]).then(function (mods) {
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
    var items = [
      { geo: new THREE.SphereGeometry(1.05, 48, 32),                  mat: M.mint,   p: [-6.6, 2.9, 0.4] },
      { geo: new THREE.CapsuleGeometry(0.52, 1.15, 12, 24),           mat: M.mint,   p: [1.3, 3.3, -0.9] },
      { geo: new THREE.TorusKnotGeometry(0.72, 0.23, 120, 18),        mat: M.chrome, p: [2.9, 1.7, -1.3] },
      { geo: new THREE.TorusGeometry(0.74, 0.26, 24, 64),             mat: M.mint,   p: [5.6, 0.2, 0.6] },
      { geo: new THREE.ConeGeometry(0.78, 1.6, 40),                   mat: M.pearl,  p: [5.9, -3.3, 1.0] }
    ];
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

  import("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js").then(function (THREE) {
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

/* ---------- the bird over the name leans a little towards the pointer ---------- */
(function () {
  "use strict";
  var bird = document.querySelector(".hero-bird");
  var hero = document.querySelector(".hero");
  if (!bird || !hero) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  var target = 0, current = 0, running = false, raf = 0;

  function frame() {
    current += (target - current) * 0.08;
    if (Math.abs(target - current) < 0.02) { current = target; }
    bird.style.setProperty("--bird-tilt", current.toFixed(2) + "deg");
    if (Math.abs(target - current) > 0.01) {
      raf = requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }
  function nudge(delta) {
    target = Math.max(-7, Math.min(7, delta));
    if (!running) { running = true; raf = requestAnimationFrame(frame); }
  }

  hero.addEventListener("mousemove", function (e) {
    var r = bird.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    nudge(((e.clientX - cx) / Math.max(160, window.innerWidth * 0.18)) * 7);
  }, { passive: true });
  hero.addEventListener("mouseleave", function () { nudge(0); });
})();

/* ---------- a small flock drifting across the hero, with a quiet chirp ---------- */
(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero) return;

  /* bird chirp: "Bird chirp 2" by Gravity Sound, CC BY 4.0, via Wikimedia Commons */
  var CHIRP = "data:audio/mpeg;base64," + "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";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var audio = null, unlocked = false;
  function ensureAudio() {
    if (!audio) {
      audio = new Audio(CHIRP);
      audio.preload = "auto";
      audio.volume = 0.12;
    }
    return audio;
  }
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    var a = ensureAudio();
    a.volume = 0;
    var p = a.play();
    if (p && p.then) {
      p.then(function () { a.pause(); a.currentTime = 0; a.volume = 0.12; }).catch(function () {});
    }
  }
  ["pointerdown", "keydown", "touchstart", "wheel"].forEach(function (ev) {
    window.addEventListener(ev, unlock, { once: true, passive: true });
  });

  function chirp() {
    if (!unlocked) return;
    var a = ensureAudio();
    try {
      a.pause();
      a.currentTime = 0;
      a.volume = 0.12;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  if (reduce) return;

  var flock = document.createElement("div");
  flock.className = "bird-flock";
  flock.setAttribute("aria-hidden", "true");
  hero.appendChild(flock);

  var BIRD = '<svg viewBox="0 0 24 12"><path d="M1.5 8.6C5 4.2 7 4.2 11 8.6c4-4.4 6-4.4 9.5 0"/></svg>';

  function perches() {
    var out = [];
    var pic = hero.querySelector(".portrait img") || hero.querySelector(".portrait");
    if (!pic) return out;
    var h = hero.getBoundingClientRect();
    var r = pic.getBoundingClientRect();
    if (!r.width || !r.height) return out;
    var x = r.left - h.left, y = r.top - h.top;
    out = [
      { x: x + r.width * 0.15, y: y - 4 },
      { x: x + r.width * 0.85, y: y - 4 },
      { x: x + r.width * 0.17, y: y + r.height - 6 },
      { x: x + r.width * 0.83, y: y + r.height - 6 }
    ];
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function makeBird(opacity) {
    var b = document.createElement("span");
    b.className = "flock-bird";
    b.innerHTML = BIRD;
    b.style.opacity = String(opacity);
    flock.appendChild(b);
    return b;
  }

  function cross(w, h, dir) {
    var b = makeBird(0.32 + Math.random() * 0.34);
    var scale = 0.65 + Math.random() * 0.55;
    var top = h * (0.1 + Math.random() * 0.34);
    var dur = 11000 + Math.random() * 5000;
    var startX = dir === 1 ? -60 : w + 60;
    var endX = dir === 1 ? w + 60 : -60;
    var mid = startX + (endX - startX) * 0.5;
    var rise = 14 + Math.random() * 16;
    var anim = b.animate([
      { transform: "translate3d(" + startX + "px," + top + "px,0) scale(" + scale + ")" },
      { transform: "translate3d(" + mid + "px," + (top - rise) + "px,0) scale(" + scale + ")" },
      { transform: "translate3d(" + endX + "px," + (top + 6) + "px,0) scale(" + scale + ")" }
    ], { duration: dur, delay: Math.random() * 600, easing: "linear", fill: "both" });
    anim.onfinish = function () { b.remove(); };
    return { dur: dur, delay: 0 };
  }

  function land(perch, w, h, dir) {
    var b = makeBird(0.6 + Math.random() * 0.25);
    var scale = 0.8 + Math.random() * 0.3;
    var startX = dir === 1 ? -60 : w + 60;
    var approachY = Math.max(20, perch.y - 130);
    var dur = 17000;
    var away = dir === 1 ? 110 : -110;
    var frames = [
      { transform: "translate3d(" + startX + "px," + approachY + "px,0) scale(" + scale + ")", offset: 0 },
      { transform: "translate3d(" + (startX + (perch.x - startX) * 0.55) + "px," + (approachY - 26) + "px,0) scale(" + scale + ")", offset: 0.42 },
      { transform: "translate3d(" + perch.x + "px," + perch.y + "px,0) scale(" + scale + ") rotate(-4deg)", offset: 0.62 },
      { transform: "translate3d(" + perch.x + "px," + perch.y + "px,0) scale(" + scale + ") rotate(-4deg)", offset: 0.9 },
      { transform: "translate3d(" + (perch.x + away) + "px," + (perch.y - 90) + "px,0) scale(" + scale + ")", offset: 1 }
    ];
    var anim = b.animate(frames, { duration: dur, easing: "ease-in-out", fill: "both" });
    anim.onfinish = function () { b.remove(); };
    return { dur: dur, delay: 0 };
  }

  function spawn() {
    var w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;
    var dir = Math.random() < 0.5 ? 1 : -1;
    var spots = perches();
    var landers = spots.length ? (Math.random() < 0.45 ? 2 : 1) : 0;
    var chirped = 0;
    var plan = [];

    for (var i = 0; i < landers; i++) {
      var p = spots[i];
      var jitter = (i === 0 ? -1 : 1) * (10 + Math.random() * 26);
      plan.push(land({ x: p.x + jitter, y: p.y }, w, h, i === 0 ? dir : -dir));
    }
    var crossers = 2 + Math.floor(Math.random() * 2);
    for (var k = 0; k < crossers; k++) plan.push(cross(w, h, dir));

    if (chirped < 2 && Math.random() < 0.7) {
      setTimeout(chirp, plan[0].dur * (0.18 + Math.random() * 0.2));
    }
    if (Math.random() < 0.35) {
      setTimeout(chirp, plan[0].dur * (0.55 + Math.random() * 0.2));
    }
  }

  function schedule() {
    setTimeout(function () { spawn(); schedule(); }, 16000 + Math.random() * 14000);
  }
  setTimeout(function () { spawn(); schedule(); }, 2600 + Math.random() * 1400);
})();
