// CEST exchange movie on the home page.
// A radiofrequency (RF) pulse saturates protons at one frequency offset. Creatine's guanidino protons
// (+2.0 ppm from water) swap places with water protons, carrying the saturation into the water pool,
// so the water signal drops. The scene steps through offsets like a real acquisition and plots one
// Z-spectrum point per step. Pointer or slider takes over the frequency.
// Schematic: molecule counts and effect sizes are exaggerated so the effect is visible.
(() => {
  const root = document.getElementById('cest-movie');
  if (!root) return;
  const canvas = root.querySelector('.movie-canvas');
  const ctx = canvas.getContext('2d');
  const slider = root.querySelector('#cest-offset');
  const offsetOut = root.querySelector('.cm-offset');
  const playBtn = root.querySelector('.cm-play');
  const statusEl = root.querySelector('.cm-status');
  const valueEl = root.querySelector('.cm-meter-value');
  const fillEl = root.querySelector('.cm-meter-fill');
  const svg = root.querySelector('.cm-z');
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- model (rates per second) ----------
  const CR_PPM = 2.0, CR_FWHM = 0.7, W_FWHM = 0.6;
  const K_CR = 4.0, K_W = 5.0, K_EX = 1.2, R1 = 0.8;
  const N_CR = 6, N_W = 40;
  const F = (N_CR * 3) / (N_W * 2);
  const lor = (x, c, w) => { const h = w / 2; return (h * h) / (h * h + (x - c) * (x - c)); };
  const kc = (o) => K_CR * lor(o, CR_PPM, CR_FWHM);
  const kw = (o) => K_W * lor(o, 0, W_FWHM);
  // Steady state of the same two-pool exchange the particles follow.
  function zModel(o) {
    const a = kc(o), b = kw(o);
    const det = (a + K_EX + R1) * (b + K_EX * F + R1) - K_EX * K_EX * F;
    return 1 - ((a + K_EX + R1) * b + K_EX * F * a) / det;
  }

  // ---------- acquisition ----------
  const STEPS = [5, 4, 3, 2.5, 2, 1.5, 1, 0.5, 0, -0.5, -1, -2, -3, -4, -5];
  const DWELL = 1.8, WINDOW = 0.7;
  const S = {
    off: STEPS[0], mode: 'auto', playing: !reduce, visible: true, step: 0, dwell: 0,
    acc: 0, accT: 0, sweep: 0, sig: 1, frac: 1, hovering: false, resumeAt: 0, pointsDirty: true,
  };
  const points = STEPS.map(() => null);

  // ---------- scene ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const proton = () => ({ sat: false, hidden: false, pending: false, flash: 0 });
  const waters = [], crs = [], hops = [];
  for (let i = 0; i < N_W; i++) {
    waters.push({ x: rand(0, 1), y: rand(0, 1), vx: 0, vy: 0, a: rand(0, 6.283), va: rand(-1, 1), h: [proton(), proton()] });
  }
  const homes = [[0.12, 0.3], [0.38, 0.72], [0.62, 0.28], [0.88, 0.7], [0.15, 0.82], [0.85, 0.2]];
  for (let i = 0; i < N_CR; i++) {
    crs.push({ x: homes[i][0], y: homes[i][1], hx: homes[i][0], hy: homes[i][1], vx: 0, vy: 0, a: rand(0, 6.283), va: rand(-0.3, 0.3), h: [proton(), proton(), proton()] });
  }

  let W = 0, H = 0, scale = 1;
  const TOP = 44;
  const pad = () => 22 * scale;
  const fx = (x) => pad() + x * (W - 2 * pad());
  const fy = (y) => TOP + pad() + y * (H - TOP - 2 * pad());

  function nearestWater(c) {
    let best = null, bd = Infinity;
    for (const w of waters) {
      const d = (w.x - c.x) ** 2 + (w.y - c.y) ** 2;
      if (d < bd && (!w.h[0].hidden || !w.h[1].hidden)) { bd = d; best = w; }
    }
    return best;
  }

  function relax(p, k, dt) {
    if (p.hidden) return;
    if (!p.sat) { if (Math.random() < k * dt) { p.sat = true; p.flash = 1; } }
    else if (Math.random() < R1 * dt) p.sat = false;
  }

  function simulate(dt, animate) {
    const a = kc(S.off), b = kw(S.off);
    for (const w of waters) for (const p of w.h) relax(p, b, dt);
    for (const c of crs) {
      for (let j = 0; j < 3; j++) {
        const p = c.h[j];
        relax(p, a, dt);
        if (p.hidden || Math.random() >= K_EX * dt) continue;
        const w = nearestWater(c);
        if (!w) continue;
        let wi = Math.random() < 0.5 ? 0 : 1;
        if (w.h[wi].hidden) wi = 1 - wi;
        const q = w.h[wi];
        if (q.hidden) continue;
        if (animate) {
          hops.push({ c, j, w, wi, t: 0, dur: 0.34, sA: p.sat, sB: q.sat });
          p.hidden = q.hidden = true; q.pending = p.sat;
        } else {
          const s = p.sat; p.sat = q.sat; q.sat = s;
        }
      }
    }
    for (let i = hops.length - 1; i >= 0; i--) {
      const hp = hops[i];
      hp.t += dt;
      if (hp.t >= hp.dur || !animate) {
        const p = hp.c.h[hp.j], q = hp.w.h[hp.wi];
        p.sat = hp.sB; q.sat = hp.sA; p.hidden = q.hidden = false;
        hops.splice(i, 1);
      }
    }
    // water signal = fraction of water protons not saturated
    let n = 0, sat = 0;
    for (const w of waters) for (const p of w.h) { n++; if (p.hidden ? p.pending : p.sat) sat++; }
    S.frac = 1 - sat / n;
    S.sig += (S.frac - S.sig) * (1 - Math.exp(-dt / 0.35));
  }

  function move(dt) {
    for (const w of waters) {
      w.vx += (Math.random() - 0.5) * 0.9 * dt; w.vy += (Math.random() - 0.5) * 0.9 * dt;
      w.vx *= 1 - 0.9 * dt; w.vy *= 1 - 0.9 * dt;
      w.x += w.vx * dt; w.y += w.vy * dt;
      if (w.x < 0) { w.x = 0; w.vx = Math.abs(w.vx); } if (w.x > 1) { w.x = 1; w.vx = -Math.abs(w.vx); }
      if (w.y < 0) { w.y = 0; w.vy = Math.abs(w.vy); } if (w.y > 1) { w.y = 1; w.vy = -Math.abs(w.vy); }
      w.va += (Math.random() - 0.5) * 3 * dt; w.va *= 1 - 0.5 * dt; w.a += w.va * dt;
    }
    for (const c of crs) {
      c.vx += ((Math.random() - 0.5) * 0.25 + (c.hx - c.x) * 0.6) * dt;
      c.vy += ((Math.random() - 0.5) * 0.25 + (c.hy - c.y) * 0.6) * dt;
      c.vx *= 1 - 1.2 * dt; c.vy *= 1 - 1.2 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.va += (Math.random() - 0.5) * 0.6 * dt; c.va *= 1 - 0.6 * dt; c.a += c.va * dt;
    }
    for (const list of [waters, crs]) for (const m of list) for (const p of m.h) p.flash = Math.max(0, p.flash - dt * 2.2);
  }

  function acquire(dt) {
    if (S.mode === 'auto') {
      S.dwell += dt;
      if (S.dwell > DWELL - WINDOW) { S.acc += S.frac * dt; S.accT += dt; }
      if (S.dwell >= DWELL) {
        points[S.step] = { v: S.acc / S.accT, sweep: S.sweep };
        S.pointsDirty = true;
        S.step += 1;
        if (S.step >= STEPS.length) { S.step = 0; S.sweep += 1; }
        setOffset(STEPS[S.step]);
        S.dwell = 0; S.acc = 0; S.accT = 0;
      }
    } else if (!S.hovering && performance.now() > S.resumeAt) {
      let best = 0;
      STEPS.forEach((o, i) => { if (Math.abs(o - S.off) < Math.abs(STEPS[best] - S.off)) best = i; });
      S.mode = 'auto'; S.step = best; S.dwell = 0; S.acc = 0; S.accT = 0;
      setOffset(STEPS[best]);
    }
  }

  // ---------- drawing ----------
  let col = {};
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    col = { text: v('--text'), muted: v('--muted'), accent: v('--accent'), surface: v('--surface'), border: v('--border') };
  }
  const fmt = (o) => (o > 0.04 ? '+' : o < -0.04 ? '\u2212' : '') + Math.abs(o).toFixed(1);
  const target = (o) => (Math.abs(o - CR_PPM) <= 0.5 ? 'creatine' : Math.abs(o) <= 0.5 ? 'water' : '');

  function waterGeom(w) {
    const X = fx(w.x), Y = fy(w.y), b = 9 * scale, h = 0.911;
    return { O: [X, Y], H: [[X + b * Math.cos(w.a - h), Y + b * Math.sin(w.a - h)], [X + b * Math.cos(w.a + h), Y + b * Math.sin(w.a + h)]] };
  }
  function crGeom(c) {
    const X = fx(c.x), Y = fy(c.y), s = scale, L = 15 * s, hb = 9 * s, t = 12 * s;
    const N = [0, 1, 2].map((k) => { const a = c.a + k * 2.0944; return [X + L * Math.cos(a), Y + L * Math.sin(a), a]; });
    const [n0, n1, n2] = N;
    const H = [
      [n1[0] + hb * Math.cos(n1[2] - 0.55), n1[1] + hb * Math.sin(n1[2] - 0.55)],
      [n1[0] + hb * Math.cos(n1[2] + 0.55), n1[1] + hb * Math.sin(n1[2] + 0.55)],
      [n2[0] + hb * Math.cos(n2[2]), n2[1] + hb * Math.sin(n2[2])],
    ];
    const t1 = [n0[0] + t * Math.cos(n0[2] + 0.5), n0[1] + t * Math.sin(n0[2] + 0.5)];
    const t2 = [t1[0] + t * Math.cos(n0[2] - 0.5), t1[1] + t * Math.sin(n0[2] - 0.5)];
    const t3 = [t2[0] + t * Math.cos(n0[2] + 0.5), t2[1] + t * Math.sin(n0[2] + 0.5)];
    const m = [n0[0] + 11 * s * Math.cos(n0[2] - 1.2), n0[1] + 11 * s * Math.sin(n0[2] - 1.2)];
    return { C: [X, Y], N, H, tail: [n0, t1, t2, t3], m };
  }

  function circle(x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 1; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function drawProton(x, y, p) {
    const r = 4.3 * scale;
    if (p.flash > 0) { ctx.globalAlpha = p.flash * 0.8; circle(x, y, r + 7 * scale * (1 - p.flash), null, col.accent, 1.5); ctx.globalAlpha = 1; }
    if (p.sat) circle(x, y, r, col.accent);
    else circle(x, y, r, col.surface, col.muted, 1.2);
  }
  function line(pts, color, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke();
  }

  function drawRF(time) {
    const tag = target(S.off);
    const c = tag ? col.accent : col.muted;
    ctx.font = `500 ${Math.round(12.5 * Math.max(scale, 0.9))}px "IBM Plex Sans", system-ui, sans-serif`;
    ctx.textBaseline = 'middle'; ctx.fillStyle = col.text;
    const label = `RF saturation at ${fmt(S.off)} ppm` + (tag ? `, on ${tag}` : '');
    ctx.fillText(label, 14, 22);
    const x0 = 14 + ctx.measureText(label).width + 18, x1 = W - 14;
    if (x1 - x0 < 40) return;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 2) {
      const u = (x - x0) / (x1 - x0);
      const env = Math.pow(Math.sin(Math.PI * u), 2) * (0.6 + 0.4 * Math.sin(time * 2.2 - u * 6));
      const y = 22 + 8 * env * Math.sin(u * 70 - time * 9);
      if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke();
    line([[0, TOP], [W, TOP]], col.border, 1);
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = col.surface; ctx.fillRect(0, 0, W, H);
    drawRF(time);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const wg = waters.map(waterGeom), cg = crs.map(crGeom);
    // water
    wg.forEach((g, i) => {
      for (let k = 0; k < 2; k++) if (!waters[i].h[k].hidden) line([g.O, g.H[k]], col.muted, 1.4 * scale);
      circle(g.O[0], g.O[1], 5.6 * scale, col.muted);
      for (let k = 0; k < 2; k++) if (!waters[i].h[k].hidden) drawProton(g.H[k][0], g.H[k][1], waters[i].h[k]);
    });
    // creatine
    ctx.font = `500 ${Math.round(11 * Math.max(scale, 0.9))}px "IBM Plex Sans", system-ui, sans-serif`;
    cg.forEach((g, i) => {
      const c = crs[i];
      line(g.tail, col.text, 1.6 * scale);
      line([g.tail[0], g.m], col.text, 1.6 * scale);
      g.N.forEach((n) => line([g.C, n], col.text, 1.8 * scale));
      // C=NH double bond
      const n2 = g.N[2], dx = -Math.sin(n2[2]) * 3 * scale, dy = Math.cos(n2[2]) * 3 * scale;
      line([[g.C[0] + dx, g.C[1] + dy], [n2[0] + dx, n2[1] + dy]], col.text, 1.2 * scale);
      if (!c.h[0].hidden) line([g.N[1], g.H[0]], col.text, 1.4 * scale);
      if (!c.h[1].hidden) line([g.N[1], g.H[1]], col.text, 1.4 * scale);
      if (!c.h[2].hidden) line([g.N[2], g.H[2]], col.text, 1.4 * scale);
      circle(g.C[0], g.C[1], 5 * scale, col.text);
      g.N.forEach((n) => circle(n[0], n[1], 6 * scale, col.surface, col.text, 2 * scale));
      for (let k = 0; k < 3; k++) if (!c.h[k].hidden) drawProton(g.H[k][0], g.H[k][1], c.h[k]);
      const end = g.tail[3];
      ctx.fillStyle = col.muted; ctx.textBaseline = 'middle';
      const tw = ctx.measureText('creatine').width;
      let lx = end[0] + (Math.cos(g.N[0][2]) >= 0 ? 5 : -5 - tw);
      lx = Math.max(6, Math.min(W - tw - 6, lx));
      ctx.fillText('creatine', lx, Math.max(TOP + 10, Math.min(H - 8, end[1])));
    });
    // exchanging protons in flight
    for (const hp of hops) {
      const ci = crs.indexOf(hp.c), wi = waters.indexOf(hp.w);
      const A = cg[ci].H[hp.j], B = wg[wi].H[hp.wi];
      const u = hp.t / hp.dur, e = u * u * (3 - 2 * u);
      ctx.globalAlpha = 0.3; line([A, B], col.muted, 1); ctx.globalAlpha = 1;
      const lift = Math.sin(Math.PI * e) * 8 * scale;
      const pa = { sat: hp.sA, flash: 0 }, pb = { sat: hp.sB, flash: 0 };
      drawProton(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e - lift, pa);
      drawProton(B[0] + (A[0] - B[0]) * e, B[1] + (A[1] - B[1]) * e + lift, pb);
    }
  }

  // ---------- side panel ----------
  const X0 = 34, X1 = 250, YT = 12, YB = 122;
  const px = (o) => X0 + ((5 - o) / 10) * (X1 - X0);
  const pz = (z) => YB - z * (YB - YT);
  const el = (name, attrs, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; };
  el('line', { x1: X0, y1: YB, x2: X1, y2: YB, class: 'cm-axis' });
  el('line', { x1: X0, y1: YT, x2: X0, y2: YB, class: 'cm-axis' });
  el('line', { x1: X0, y1: YT, x2: X1, y2: YT, class: 'cm-grid' });
  [4, 2, 0, -2, -4].forEach((o) => {
    el('line', { x1: px(o), y1: YB, x2: px(o), y2: YB + 4, class: 'cm-axis' });
    el('text', { x: px(o), y: YB + 16, 'text-anchor': 'middle' }).textContent = o < 0 ? '\u2212' + -o : String(o);
  });
  el('text', { x: (X0 + X1) / 2, y: YB + 33, 'text-anchor': 'middle' }).textContent = 'Saturation offset (ppm)';
  el('text', { x: X0 - 7, y: YT + 4, 'text-anchor': 'end' }).textContent = '1';
  el('text', { x: X0 - 7, y: YB + 4, 'text-anchor': 'end' }).textContent = '0';
  let d = '';
  for (let i = 0; i <= 200; i++) { const o = 5 - i * 0.05; d += (i ? 'L' : 'M') + px(o).toFixed(1) + ',' + pz(zModel(o)).toFixed(1); }
  el('path', { d, class: 'cm-model' });
  const cursor = el('line', { x1: 0, y1: YT, x2: 0, y2: YB, class: 'cm-cursor' });
  const dots = STEPS.map((o) => el('circle', { cx: px(o), cy: YB, r: 3.4, class: 'cm-dot', visibility: 'hidden' }));
  const live = el('circle', { cx: 0, cy: 0, r: 4.2, class: 'cm-live' });

  function setOffset(o) {
    S.off = Math.max(-5, Math.min(5, o));
    slider.value = String(-S.off);
    const text = `${fmt(S.off)} ppm`;
    offsetOut.textContent = text;
    slider.setAttribute('aria-valuetext', text);
  }

  function updatePanel() {
    valueEl.textContent = S.sig.toFixed(2);
    fillEl.style.transform = `scaleX(${Math.max(0, Math.min(1, S.sig)).toFixed(3)})`;
    const x = px(S.off).toFixed(1);
    cursor.setAttribute('x1', x); cursor.setAttribute('x2', x);
    live.setAttribute('cx', x); live.setAttribute('cy', pz(S.sig).toFixed(1));
    if (S.pointsDirty) {
      points.forEach((p, i) => {
        if (!p) return;
        dots[i].setAttribute('visibility', 'visible');
        dots[i].setAttribute('cy', pz(p.v).toFixed(1));
        dots[i].setAttribute('class', p.sweep === S.sweep ? 'cm-dot' : 'cm-dot is-old');
      });
      S.pointsDirty = false;
    }
    const msg = !S.playing ? 'Paused' : S.mode === 'auto' ? 'Stepping through frequencies, one point at a time' : 'You are setting the frequency';
    if (statusEl.textContent !== msg) statusEl.textContent = msg;
  }

  // ---------- loop ----------
  let raf = 0, last = 0;
  function frame(ts) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
    last = ts;
    move(dt); simulate(dt, true); acquire(dt);
    draw(ts / 1000); updatePanel();
    start();
  }
  function start() {
    if (!raf && S.playing && S.visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function redraw() { draw(performance.now() / 1000); updatePanel(); }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.max(0.72, Math.min(1.15, W / 820));
    readColors(); redraw();
  }

  // ---------- input ----------
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    S.hovering = true; S.mode = 'manual';
    setOffset(5 - 10 * ((e.clientX - r.left) / r.width));
    if (!S.playing) redraw();
  });
  canvas.addEventListener('pointerleave', () => { S.hovering = false; S.resumeAt = performance.now() + 1500; });
  slider.addEventListener('input', () => {
    S.mode = 'manual'; S.resumeAt = performance.now() + 4000;
    setOffset(-parseFloat(slider.value));
    if (!S.playing) redraw();
  });
  playBtn.addEventListener('click', () => {
    S.playing = !S.playing;
    playBtn.textContent = S.playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', String(!S.playing));
    if (S.playing) start(); else updatePanel();
  });
  document.addEventListener('visibilitychange', start);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { S.visible = entries[0].isIntersecting; start(); }).observe(canvas);
  }
  new MutationObserver(() => { readColors(); redraw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); redraw(); });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);

  // ---------- start ----------
  if (reduce) {
    // No autoplay: show the finished spectrum and the scene at the creatine frequency.
    STEPS.forEach((o, i) => { points[i] = { v: zModel(o), sweep: 0 }; });
    setOffset(CR_PPM);
    for (let i = 0; i < 160; i++) simulate(0.05, false);
    S.sig = S.frac;
    playBtn.textContent = 'Play'; playBtn.setAttribute('aria-pressed', 'true');
  } else {
    setOffset(STEPS[0]);
    for (let i = 0; i < 60; i++) simulate(0.05, false);
    S.sig = S.frac;
  }
  resize();
  start();
})();
