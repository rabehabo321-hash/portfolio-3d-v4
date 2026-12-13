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
      props.push({ m: m, sh: sh, y0: pp[1], ph: i * 0.9, sp: 0.12 + (i % 4) * 0.05, ax: i % 3 });
    });

    /* On phones the only prop is placed by measurement, not by hand: it goes in the
       empty band between the availability line and the portrait, and is hidden if
       that band cannot hold it. */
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
      var top, bottom, nx = 0;
      if (b1b - b1t >= 44) { top = b1t; bottom = b1b; }
      else if (b2b - b2t >= 44) { top = b2t; bottom = b2b; nx = 0.28; }
      else { o.m.visible = false; if (o.sh) o.sh.visible = false; return; }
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
      if (narrow) phonePlace();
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

/* ---- contact: a chrome sphere that follows the pointer, damped ---- */
(function () {
  "use strict";
  var host = document.querySelector(".contact-card") || document.querySelector("#contact");
  var slot = document.querySelector(".contact-sphere-slot") || host;
  if (!host || !slot) return;
  if (!window.matchMedia("(pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  Promise.all([
    import("three"),
    import("three/addons/environments/RoomEnvironment.js").catch(function () { return null; })
  ]).then(function (mods) {
    var THREE = mods[0], ROOM = mods[1];
    var canvas = document.createElement("canvas");
    canvas.className = "contact-sphere";
    slot.appendChild(canvas);
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (e) { console.warn("contact sphere renderer failed:", e && e.message); canvas.remove(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 4.4);
    try {
      var pmrem = new THREE.PMREMGenerator(renderer);
      var envScene = ROOM ? new ROOM.RoomEnvironment() : new THREE.Scene();
      scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    } catch (e) { console.warn("contact sphere env failed:", e && e.message); }
    var ball = new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 64, 48),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, envMapIntensity: 1.3 })
    );
    scene.add(ball);
    window.__rmBall = { ball: ball, camera: camera, renderer: renderer, host: host };
    var l1 = new THREE.DirectionalLight(0xffffff, 1.7); l1.position.set(3, 4, 6); scene.add(l1);
    var l2 = new THREE.DirectionalLight(0x35b98b, 1.1); l2.position.set(-4, -2, 3); scene.add(l2);
    function size() {
      var r = slot.getBoundingClientRect();
      renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
      camera.aspect = Math.max(1, r.width) / Math.max(1, r.height);
      camera.updateProjectionMatrix();
    }
    var tx = 0, ty = 0, x = 0, y = 0, visible = true;
    var RADIUS = 0.72;
    function cardBox() { return host.getBoundingClientRect(); }
    /* the sphere sits in its own grid column beside the pills; the pointer nudges it
       inside that column and never past it. */
    function frameBox() {
      var r = slot.getBoundingClientRect();
      if (getComputedStyle(slot).display === "none" || r.width < 80 || r.height < 80) { canvas.style.display = "none"; return null; }
      canvas.style.display = "";
      return r;
    }
    var tanH = Math.tan(camera.fov * Math.PI / 360);
    function worldX(px, r) { return ((px / Math.max(1, r.width)) * 2 - 1) * tanH * camera.aspect * camera.position.z; }
    function worldY(py, r) { return -((py / Math.max(1, r.height)) * 2 - 1) * tanH * camera.position.z; }
    size();
    window.addEventListener("resize", size);
    requestAnimationFrame(size);
    setTimeout(size, 400);
    window.addEventListener("pointermove", function (e) {
      var r = frameBox();
      if (!r) return;
      var card = host.getBoundingClientRect();
      var px = Math.max(r.width * 0.16, Math.min(r.width * 0.84, (e.clientX - r.left)));
      var py = Math.max(r.height * 0.16, Math.min(r.height * 0.84, (e.clientY - card.top) - (r.top - card.top)));
      tx = worldX(px, r);
      ty = worldY(py, r);
    }, { passive: true });
    (function initPlace() {
      var r = frameBox();
      if (!r) return;
      tx = x = 0; ty = y = 0;
    })();
    window.addEventListener("scroll", function () { frameBox(); }, { passive: true });

    (function loop() {
      requestAnimationFrame(loop);
      if (window.__rmBall) { window.__rmBall.frames = (window.__rmBall.frames || 0) + 1; window.__rmBall.tx = tx; window.__rmBall.visible = visible; }
      if (!visible || document.hidden) return;
      x += (tx - x) * 0.07; y += (ty - y) * 0.07;
      ball.position.set(x, y, 0);
      ball.rotation.y += 0.004;
      renderer.render(scene, camera);
    })();
  }).catch(function (e) { console.warn("contact sphere failed:", e && e.message); });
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
  if (reduce) { h1.classList.add("written"); return; }
  var STEP = 65, DUR = 420;
  var cursor = document.createElement("span");
  cursor.className = "brush-cursor";
  cursor.setAttribute("aria-hidden", "true");
  h1.appendChild(cursor);
  h1.classList.add("writing");
  letters.forEach(function (l, i) { l.style.animationDelay = (i * STEP) + "ms"; });
  var t0 = performance.now(), total = letters.length * STEP + DUR;
  function place(now) {
    var t = Math.max(0, (now || 0) - t0);
    var i = Math.max(0, Math.min(letters.length - 1, Math.floor(t / STEP)));
    if (!letters[i]) { cursor.remove(); return; }
    var r = letters[i].getBoundingClientRect(), hr = h1.getBoundingClientRect();
    cursor.style.transform = "translate(" + (r.left - hr.left + r.width * 0.55) + "px," + (r.top - hr.top) + "px)";
    cursor.style.height = r.height + "px";
    if (t < total) requestAnimationFrame(place);
    else { cursor.classList.add("gone"); setTimeout(function () { cursor.remove(); }, 420); }
  }
  requestAnimationFrame(place);
  setTimeout(function () { h1.classList.add("written"); h1.classList.remove("writing"); }, total + 60);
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
  var counters = [].slice.call(document.querySelectorAll(".wf-n, .project-index"));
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
