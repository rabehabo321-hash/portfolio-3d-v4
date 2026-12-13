/* The hero stage: a 3D floor, a wireframe form and drifting points behind the
   portrait. three.js loads after first paint from a CDN. With reduced motion it
   renders one still frame; without WebGL, or if the CDN fails, the CSS grid
   poster in .stage is what the visitor sees, and nothing else changes. */
(function () {
  "use strict";

  var canvas = document.getElementById("scene");
  if (!canvas) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var narrow = window.innerWidth < 760;

  function hasWebGL() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }
  if (!hasWebGL()) return;

  var SRC = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";

  import(SRC).then(function (THREE) {
    var hero = canvas.parentElement.parentElement; // .hero

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 2));

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0e1416, 0.085);

    var camera = new THREE.PerspectiveCamera(46, 1, 0.1, 120);
    camera.position.set(0, 1.5, 6.4);
    camera.lookAt(0, -0.2, 0);

    function tokens() {
      var cs = getComputedStyle(document.documentElement);
      return {
        grid: (cs.getPropertyValue("--mint") || "#35b98b").trim(),
        point: (cs.getPropertyValue("--mint-2") || "#7ee7bd").trim(),
        bg: (cs.getPropertyValue("--bg") || "#0e1416").trim()
      };
    }
    var tk = tokens();

    /* ---- floor grid ---- */
    var grid = new THREE.GridHelper(40, 40, tk.grid, tk.grid);
    grid.position.y = -1.9;
    grid.material.transparent = true;
    grid.material.opacity = 0.34;
    grid.material.depthWrite = false;
    scene.add(grid);

    /* ---- wireframe form, behind the portrait ---- */
    var geo = new THREE.IcosahedronGeometry(1.35, 1);
    var wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(geo),
      new THREE.LineBasicMaterial({ color: tk.grid, transparent: true, opacity: 0.55 })
    );
    wire.position.set(1.15, 1.35, -1.4);
    wire.scale.setScalar(0.95);
    scene.add(wire);

    /* ---- lights: the stage was all unlit lines; a solid object needs them ---- */
    var hemi = new THREE.HemisphereLight(0xf3ece0, 0x0b1113, 1.1);
    scene.add(hemi);
    var key = new THREE.DirectionalLight(0xfff4e2, 1.05);
    key.position.set(2.4, 4.2, 3.6);
    scene.add(key);
    var rim = new THREE.PointLight(new THREE.Color(tk.point), 1.2, 14, 2);
    rim.position.set(-2.4, 0.6, 2.4);
    scene.add(rim);

    /* ---- the robot: a small lit figure standing on the floor grid, in the gap
       between the copy column and the portrait so it never sits under the name
       or the photo. ?robot=0 renders the stage without it. ---- */
    var robot = new THREE.Group();
    var visor = null, chest = null, ring = null;
    if (!/[?&]robot=0/.test(location.search) && !narrow) {
      var metal = new THREE.MeshStandardMaterial({ color: 0x46b08c, roughness: 0.9, metalness: 0.02 });
      var darkm = new THREE.MeshStandardMaterial({ color: 0x33403c, roughness: 0.95, metalness: 0.02 });
      var glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(tk.point) });

      var body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.32), metal);
      body.position.y = 0.42;
      robot.add(body);

      chest = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.02), glow);
      chest.position.set(0, 0.46, 0.17);
      robot.add(chest);

      var head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.3), metal);
      head.position.y = 0.88;
      robot.add(head);

      visor = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.09, 0.02), glow);
      visor.position.set(0, 0.9, 0.16);
      robot.add(visor);

      var ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 6), darkm);
      ant.position.y = 1.09;
      robot.add(ant);
      var tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), glow);
      tip.position.y = 1.18;
      robot.add(tip);

      [-1, 1].forEach(function (sgn) {
        var arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.12), metal);
        arm.position.set(sgn * 0.33, 0.45, 0);
        arm.rotation.z = sgn * 0.12;
        robot.add(arm);
        var hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 14), darkm);
        hand.position.set(sgn * 0.37, 0.25, 0);
        robot.add(hand);
      });

      ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.006, 8, 64),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(tk.grid), transparent: true, opacity: 0.45 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.03;
      robot.add(ring);

      robot.position.set(0.72, -1.87, -0.6);
      robot.scale.setScalar(0.95);
      robot.rotation.y = -0.4;
      scene.add(robot);
    }

    /* ---- drifting points ---- */
    var COUNT = narrow ? 140 : 260;
    var pos = new Float32Array(COUNT * 3);
    var speed = new Float32Array(COUNT);
    for (var i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = Math.random() * 4.2 - 1.7;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12 - 1;
      speed[i] = 0.12 + Math.random() * 0.35;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var points = new THREE.Points(pGeo, new THREE.PointsMaterial({
      color: tk.point, size: narrow ? 0.05 : 0.045, transparent: true, opacity: 0.85,
      sizeAttenuation: true, depthWrite: false
    }));
    scene.add(points);

    function size() {
      var w = hero.clientWidth || window.innerWidth;
      var h = hero.clientHeight || 620;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    size();
    window.addEventListener("resize", size);

    /* pointer parallax, small on purpose */
    var tx = 0, ty = 0, px = 0, py = 0;
    window.addEventListener("pointermove", function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 0.5;
      ty = (e.clientY / window.innerHeight - 0.5) * 0.3;
    }, { passive: true });

    var visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    }

    var clock = 0;
    function frame() {
      requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      clock += 0.006;
      px += (tx - px) * 0.045;
      py += (ty - py) * 0.045;
      camera.position.x = px * 1.6;
      camera.position.y = 1.5 + py * 1.1;
      camera.lookAt(0, -0.2, 0);

      wire.rotation.y = clock * 0.45;
      wire.rotation.x = Math.sin(clock * 0.3) * 0.18;
      wire.position.y = 1.35 + Math.sin(clock * 0.7) * 0.07;

      if (robot.parent) {
        robot.position.y = -1.87 + Math.sin(clock * 1.4) * 0.03;
        robot.rotation.y = -0.4 + Math.sin(clock * 0.45) * 0.2;
        if (visor) visor.material.color.set(tk.point);
      }

      var arr = pGeo.attributes.position.array;
      for (var k = 0; k < COUNT; k++) {
        arr[k * 3 + 1] += speed[k] * 0.004;
        if (arr[k * 3 + 1] > 2.6) arr[k * 3 + 1] = -1.8;
      }
      pGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    }

    if (reduce) {
      renderer.render(scene, camera); // one still frame, then stop
    } else {
      frame();
    }
    hero.classList.add("has-3d");

    /* the page can switch theme; the stage follows it */
    window.__rmStage = {
      retheme: function () {
        var t = tokens();
        grid.material.color.set(t.grid);
        wire.material.color.set(t.grid);
        points.material.color.set(t.point);
        if (visor) { visor.material.color.set(t.point); chest.material.color.set(t.point); }
        if (ring) ring.material.color.set(t.grid);
        hemi.groundColor.set(t.bg);
        scene.fog.color.set(t.bg);
        renderer.render(scene, camera);
      }
    };
  }).catch(function () { /* the CSS poster stays */ });
})();
