/* v5 hero: a wide scattered scene of real 3D props around the name. Orthographic,
   so framing is predictable at any aspect; props drift with scroll, settle once.
   Real GLB models (see LICENCES.md), one matte light setup, DPR capped for phones. */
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
    import("three/addons/loaders/GLTFLoader.js").catch(function () { return null; })
  ]).then(function (mods) {
    var THREE = mods[0], GLTF = mods[1];
    var stage = canvas.parentElement;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    var scene = new THREE.Scene();
    var camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
    camera.position.set(0, 0, 14);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0xf3ece0, 0x0b1113, 1.55));
    var key = new THREE.DirectionalLight(0xfff4e2, 2.1);
    key.position.set(3, 5, 6);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0x35b98b, 0.5);
    rim.position.set(-4, -2, 3);
    scene.add(rim);

    var clay = new THREE.MeshStandardMaterial({ color: 0x5fd3a6, roughness: 0.88, metalness: 0.02 });
    var clay2 = new THREE.MeshStandardMaterial({ color: 0x35b98b, roughness: 0.9, metalness: 0.02 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x4a5a55, roughness: 0.95, metalness: 0.02 });

    var group = new THREE.Group();
    scene.add(group);

    /* scattered props, placed in the four corners so the name stays clear */
    var props = [];
    function add(mesh, nx, ny, s) {
      mesh.position.set(nx, ny, 0);
      mesh.scale.setScalar(s);
      group.add(mesh);
      props.push({ m: mesh, y0: ny, ph: props.length * 1.1, sp: 0.25 + props.length * 0.05 });
      return mesh;
    }
    add(new THREE.Mesh(new THREE.TorusKnotGeometry(0.5, 0.17, 90, 14), clay), -4.4, 1.9, 1);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), dark), 4.5, -1.9, 1);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 24), clay2), 4.2, 2.1, 1);
    add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), clay), -4.3, -2.0, 1);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.28, 40), dark), -2.4, -2.4, 1);

    /* the real model: a glTF duck, loaded lazily from the inlined GLB */
    if (GLTF && window.RM_DUCK) {
      new GLTF.GLTFLoader().load(window.RM_DUCK, function (g) {
        var m = g.scene;
        var box = new THREE.Box3().setFromObject(m);
        var size = new THREE.Vector3(); box.getSize(size);
        var k = 2.0 / Math.max(size.x, size.y, size.z);
        m.scale.setScalar(k);
        m.position.set(0, 0, 0);
        var wrap = new THREE.Group();
        wrap.add(m);
        wrap.traverse(function (o) { if (o.isMesh) { o.material.roughness = 0.75; o.material.metalness = 0.05; } });
        add(wrap, 2.6, 2.2, 1);
        wrap.rotation.y = -0.5;
        render();
      }, undefined, function () {});
    }

    function size() {
      var w = stage.clientWidth || window.innerWidth, h = stage.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      var half = narrow ? 7.2 : 6.0;
      var aspect = w / h;
      camera.top = half; camera.bottom = -half;
      camera.left = -half * aspect; camera.right = half * aspect;
      camera.updateProjectionMatrix();
      /* re-place props for the current framing */
      for (var i = 0; i < props.length; i++) {
        var p = props[i], fx = p.fx, fy = p.fy;
        p.m.position.x = fx * half * aspect * 0.78;
        p.m.position.y = fy * half * 0.72;
        p.y0 = p.m.position.y;
      }
    }
    /* store normalised corners */
    var corners = [[-0.86, 0.62], [0.88, -0.55], [0.8, 0.7], [-0.84, -0.6], [-0.45, -0.82], [0.5, 0.72]];
    for (var i = 0; i < props.length; i++) { props[i].fx = corners[i % corners.length][0]; props[i].fy = corners[i % corners.length][1]; }

    var clock = 0, sy = 0;
    function render() {
      renderer.render(scene, camera);
    }
    function frame() {
      requestAnimationFrame(frame);
      if (document.hidden) return;
      clock += 0.008;
      for (var k = 0; k < props.length; k++) {
        var o = props[k];
        o.m.position.y = o.y0 + Math.sin(clock * 0.9 + o.ph) * 0.09;
        o.m.rotation.y += 0.0016 * (1 + o.sp);
        o.m.rotation.x = Math.sin(clock * 0.5 + o.ph) * 0.12;
      }
      group.rotation.z = sy * 0.00004;
      render();
    }
    size();
    window.addEventListener("resize", size);
    window.addEventListener("scroll", function () { sy = window.scrollY || 0; }, { passive: true });

    if (reduce) { render(); }
    else { frame(); }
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
