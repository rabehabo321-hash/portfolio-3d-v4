/* ============================================================
   Spider-web hero background — Option B "Spun on load"
   Plain SVG, no library, no third-party code.
   Drop into v7:
     1. <link rel="stylesheet" href="./web-b.css"> in <head>
     2. <div class="web-layer" id="web-b" aria-hidden="true"></div>
        as the first child of <section class="hero">
     3. <script src="./web-b.js" defer></script> before </body>
   Draw-in is pure CSS (stroke-dashoffset on pathLength="1"), so it
   costs nothing after the first two seconds. The mask keeps the
   silk off the name, the copy and the portrait.
   ============================================================ */
(() => {
  'use strict';
  const layer = document.getElementById('web-b');
  if (!layer) return;
  const hero = layer.closest('section') || layer.parentElement;
  const NS = 'http://www.w3.org/2000/svg';
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');

  let seed = 77003;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const f = n => Math.round(n * 10) / 10;
  const E = (name, attrs = {}) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };

  let timer;

  function thread(g, d, op, delay, len, bright) {
    const p = E('path', {
      d, class: 'thread draw' + (bright ? ' thread--bright' : ''),
      pathLength: 1
    });
    p.style.strokeOpacity = op;
    p.style.setProperty('--d', delay.toFixed(2) + 's');
    p.style.setProperty('--len', len.toFixed(2) + 's');
    g.appendChild(p);
  }

  /* orb web; delays run outward-first: spokes, then spiral ring by ring */
  function orb(g, cx, cy, rx, ry, spokes, rings, rot, t0) {
    const ang = [];
    for (let i = 0; i < spokes; i++) ang.push(rot + i * 2 * Math.PI / spokes + (rnd() - .5) * .06);

    ang.forEach((a, i) => {
      const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
      thread(g, `M${f(cx)} ${f(cy)} L${f(x)} ${f(y)}`,
        i % 3 === 0 ? .62 : .42, t0 + i * .045, .5, i % 4 === 0);
    });

    for (let k = 1; k <= rings; k++) {
      const t = Math.pow(k / rings, 1.55);
      const op = .26 + .36 * (1 - k / rings);
      const d = t0 + .5 + k * .17;
      for (let i = 0; i < spokes; i++) {
        const a1 = ang[i], a2 = ang[(i + 1) % spokes];
        const x1 = cx + rx * t * Math.cos(a1), y1 = cy + ry * t * Math.sin(a1);
        const x2 = cx + rx * t * Math.cos(a2), y2 = cy + ry * t * Math.sin(a2);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const chord = Math.hypot(x2 - x1, y2 - y1);
        const dHub = Math.hypot(cx - mx, cy - my) || 1;
        const sag = chord * .14;
        const qx = mx + (cx - mx) / dHub * sag, qy = my + (cy - my) / dHub * sag;
        thread(g, `M${f(x1)} ${f(y1)} Q${f(qx)} ${f(qy)} ${f(x2)} ${f(y2)}`, op, d + i * .012, .34);
      }
    }

    const hub = E('circle', { cx: f(cx), cy: f(cy), r: 1.6, class: 'hub' });
    g.appendChild(hub);
    return ang;
  }

  function zones(w) {
    const hr = hero.getBoundingClientRect();
    const out = [];
    /* mask each line of copy on its own, not the whole column: the silk runs in
       the gaps between them, which is what makes it read as a web */
    const list = w < 760
      ? [['.hero h1', 18], ['.hero .eyebrow', 12], ['.hero .lede', 14], ['.hero .role', 12],
         ['.hero .hero-actions', 14], ['.hero .status', 12], ['.portrait-wrap', 20]]
      : [['.hero h1', 22], ['.hero .eyebrow', 14], ['.hero .lede', 16], ['.hero .role', 14],
         ['.hero .hero-actions', 16], ['.hero .status', 14], ['.portrait-wrap', 26]];
    list.forEach(([sel, pad]) => {
      const el = hero.querySelector(sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      out.push({ x: r.left - hr.left - pad, y: r.top - hr.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 });
    });
    return out;
  }

  function build() {
    const w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;
    seed = 77003;

    const svg = E('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const defs = E('defs');
    const filter = E('filter', { id: 'webB-soft', x: '-40%', y: '-40%', width: '180%', height: '180%' });
    filter.appendChild(E('feGaussianBlur', { stdDeviation: 10 }));
    defs.appendChild(filter);
    const mask = E('mask', { id: 'webB-keepout', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h });
    mask.appendChild(E('rect', { x: 0, y: 0, width: w, height: h, fill: '#fff' }));
    zones(w).forEach(z => mask.appendChild(E('rect', {
      x: f(z.x), y: f(z.y), width: f(z.w), height: f(z.h), fill: '#000', filter: 'url(#webB-soft)'
    })));
    defs.appendChild(mask);
    svg.appendChild(defs);

    const body = E('g', { class: 'web-body', mask: 'url(#webB-keepout)' });
    svg.appendChild(body);

    /* one web across the whole hero, anchored top-right, silk running in the
       gaps between the lines of copy */
    const narrow = w < 760;
    const cx = narrow ? w - 30 : w * .74, cy = narrow ? 30 : h * .46;
    const rx = narrow ? Math.min(240, w * .62) : w * .32;
    const ry = narrow ? Math.min(250, h * .3) : h * .52;
    orb(body, cx, cy, rx, ry, narrow ? 12 : 22, narrow ? 7 : 12, -.3, .1);
    thread(body, `M${f(cx)} ${f(cy)} L${w} 0`, .42, 0, .34, true);

    if (!narrow) {
      thread(body, `M${f(cx)} ${f(cy)} L${w} ${f(cy - ry * .92)}`, .26, .06, .3);
      thread(body, `M${f(cx)} ${f(cy)} L${w} ${f(cy + ry * .92)}`, .24, .1, .3);

      /* bottom-left corner orb */
      const lx = 110, ly = h - 86, lrx = Math.min(108, w * .075), lry = Math.min(112, h * .12);
      orb(body, lx, ly, lrx, lry, 13, 7, .45, .22);
      thread(body, `M${lx} ${ly} L0 ${h}`, .38, .14, .3, true);
      thread(body, `M${lx} ${ly} L0 ${f(ly - lry)}`, .26, .2, .28);

      /* the bridge that ties the two webs together, drawn last */
      thread(body, `M${f(lx + lrx)} ${f(ly + 12)} Q${f(w * .48)} ${f(h - 4)} ${f(cx - rx)} ${f(cy + ry * .8)}`,
        .3, 1.75, 1.1, true);
    }

    layer.textContent = '';
    layer.appendChild(svg);
  }

  const rebuild = () => { clearTimeout(timer); timer = setTimeout(build, 140); };
  if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(hero);
  else window.addEventListener('resize', rebuild);
  REDUCED.addEventListener?.('change', rebuild);
  build();
})();

/* ============================================================
   The page-wide web: the same silk on a fixed layer behind the
   whole document, so it keeps running under every section.
   Built once, rebuilt only on resize: no scroll listener, no
   re-render, nothing extra to download. Section backgrounds sit
   over it as a scrim and cards stay opaque, so no text loses
   contrast.
   ============================================================ */
(() => {
  'use strict';
  const layer = document.getElementById('web-bg');
  if (!layer) return;
  const NS = 'http://www.w3.org/2000/svg';
  const f = n => Math.round(n * 10) / 10;
  const E = (name, attrs = {}) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };
  let seed = 91337;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let timer;

  function thread(g, d, op, bright) {
    const p = E('path', { d, class: 'thread draw' + (bright ? ' thread--bright' : ''), pathLength: 1 });
    p.style.strokeOpacity = op;
    p.style.setProperty('--d', '0s');
    p.style.setProperty('--len', '1.6s');
    g.appendChild(p);
  }

  function orb(g, cx, cy, rx, ry, spokes, rings, rot) {
    const ang = [];
    for (let i = 0; i < spokes; i++) ang.push(rot + i * 2 * Math.PI / spokes + (rnd() - .5) * .05);
    ang.forEach((a, i) => {
      const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
      thread(g, `M${f(cx)} ${f(cy)} L${f(x)} ${f(y)}`, i % 3 === 0 ? .34 : .22, i % 4 === 0);
    });
    for (let k = 1; k <= rings; k++) {
      const t = Math.pow(k / rings, 1.5);
      const op = .12 + .2 * (1 - k / rings);
      for (let i = 0; i < spokes; i++) {
        const a1 = ang[i], a2 = ang[(i + 1) % spokes];
        const x1 = cx + rx * t * Math.cos(a1), y1 = cy + ry * t * Math.sin(a1);
        const x2 = cx + rx * t * Math.cos(a2), y2 = cy + ry * t * Math.sin(a2);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const chord = Math.hypot(x2 - x1, y2 - y1);
        const dHub = Math.hypot(cx - mx, cy - my) || 1;
        const sag = chord * .14;
        const qx = mx + (cx - mx) / dHub * sag, qy = my + (cy - my) / dHub * sag;
        thread(g, `M${f(x1)} ${f(y1)} Q${f(qx)} ${f(qy)} ${f(x2)} ${f(y2)}`, op);
      }
    }
  }

  function build() {
    const w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) return;
    seed = 91337;
    const svg = E('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const body = E('g', { class: 'web-body' });
    svg.appendChild(body);

    const rx1 = Math.min(300, w * .26), ry1 = Math.min(330, h * .42);
    orb(body, w - rx1 * .45, h * .16, rx1, ry1, 18, 10, -.25);
    const rx2 = Math.min(210, w * .2), ry2 = Math.min(240, h * .3);
    orb(body, rx2 * .35, h * .78, rx2, ry2, 14, 8, .5);

    thread(body, `M0 ${f(h * .12)} Q${f(w * .5)} ${f(h * .02)} ${w} ${f(h * .3)}`, .22, true);
    thread(body, `M0 ${f(h * .9)} Q${f(w * .55)} ${f(h * .99)} ${w} ${f(h * .62)}`, .18, true);

    layer.textContent = '';
    layer.appendChild(svg);
  }

  const rebuild = () => { clearTimeout(timer); timer = setTimeout(build, 160); };
  window.addEventListener('resize', rebuild);
  build();
})();
