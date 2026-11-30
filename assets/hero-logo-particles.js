/* =========================================================
   VISTAS ACM — Hero logo particle field
   ---------------------------------------------------------
   The logo is rendered as a field of tiny particles that keep the
   logo's real pixel colours. Particles are only disturbed where the
   cursor actually is:

   - they are pushed away from the pointer with a smooth falloff
   - a moving pointer drags them along like a hand through sand
   - every particle has its own mass, spring and damping, so the
     motion is organic instead of uniform
   - when the pointer leaves, a damped spring pulls each particle
     back to its home pixel (with a soft overshoot) until the logo
     is perfectly restored

   At rest the canvas shows a pixel-perfect copy of the logo, and
   only displaced particles are simulated, so it stays cheap.
========================================================= */
(() => {
  const mark = document.querySelector('.hero .mark');
  if (!mark) return;
  const img = mark.querySelector('img');
  if (!img) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-logo-particles';
  canvas.setAttribute('aria-hidden', 'true');
  mark.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const base = document.createElement('canvas');       // pixel-perfect logo at rest
  const bctx = base.getContext('2d');
  const probe = document.createElement('canvas');      // used to read source pixels
  const pctx = probe.getContext('2d', { willReadFrequently: true });

  /* ---------- tuning ---------- */
  const RADIUS_RATIO   = 0.17;   // interaction radius relative to logo width
  const PUSH           = 1.15;   // outward push from the pointer
  const DRAG           = 0.42;   // how much pointer velocity is transferred
  const SWIRL          = 0.28;   // sideways curl so scatter isn't perfectly radial
  const SPRING_MIN     = 0.010;  // return-spring stiffness range
  const SPRING_MAX     = 0.019;
  const DAMP_MIN       = 0.865;  // velocity retained per frame (lower = more drag)
  const DAMP_MAX       = 0.915;
  const SETTLE_DIST    = 0.12;   // px - below this (and slow) a particle snaps home
  const SETTLE_SPEED   = 0.04;

  /* ---------- state ---------- */
  let count = 0;
  let hx, hy, x, y, vx, vy, spring, damp, mass, phase, isActive;
  let colors = [];
  let activeList = [];           // indices of particles that are away from home
  let cssW = 0, cssH = 0, pad = 0, drawW = 0, drawH = 0, cell = 0, dpr = 1;
  let radius = 80;
  let raf = 0, lastT = 0, visible = true, ready = false;

  const pointer = { cx: 0, cy: 0, inside: false, has: false, px: 0, py: 0, vx: 0, vy: 0 };

  /* ---------- build ---------- */
  function build() {
    const W = mark.offsetWidth, H = mark.offsetHeight;
    if (!W || !H || !img.complete || !img.naturalWidth) return;

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    drawW = W * 0.78;
    drawH = drawW * img.naturalHeight / img.naturalWidth;
    pad = drawW * 0.32;                       // room for particles to fly out
    cssW = drawW + pad * 2;
    cssH = drawH + pad * 2;
    radius = drawW * RADIUS_RATIO;

    for (const c of [canvas, base]) {
      c.width = Math.round(cssW * dpr);
      c.height = Math.round(cssH * dpr);
    }
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.style.left = `${(W - cssW) / 2}px`;
    canvas.style.top = `${(H - cssH) / 2}px`;

    // pixel-perfect resting logo
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.clearRect(0, 0, cssW, cssH);
    bctx.imageSmoothingQuality = 'high';
    bctx.drawImage(img, pad, pad, drawW, drawH);

    // sample particles from the source image
    const sw = img.naturalWidth, sh = img.naturalHeight;
    probe.width = sw; probe.height = sh;
    pctx.clearRect(0, 0, sw, sh);
    pctx.drawImage(img, 0, 0);
    let data;
    try {
      data = pctx.getImageData(0, 0, sw, sh).data;
    } catch (err) {
      // Happens when the page is opened from file:// (browser blocks pixel reads).
      // Keep the normal logo visible instead of failing silently.
      console.warn('[VISTAS] Logo particles disabled - serve the site over http://localhost to enable them.', err);
      ready = false;
      mark.classList.remove('has-particles');
      canvas.style.display = 'none';
      return;
    }

    const scale = drawW / sw;                                  // css px per source px
    const step = Math.max(1, Math.round(1.7 / scale));          // ~1.7 css px per particle
    cell = step * scale;

    const tmp = [];
    for (let sy = 0; sy + step <= sh; sy += step) {
      for (let sx = 0; sx + step <= sw; sx += step) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let oy = 0; oy < step; oy++) {
          for (let ox = 0; ox < step; ox++) {
            const i = ((sy + oy) * sw + sx + ox) * 4;
            const al = data[i + 3];
            r += data[i] * al; g += data[i + 1] * al; b += data[i + 2] * al; a += al;
          }
        }
        const n = step * step;
        if (a / n < 28) continue;                               // transparent
        tmp.push([
          pad + (sx + step / 2) * scale,
          pad + (sy + step / 2) * scale,
          Math.round(r / a), Math.round(g / a), Math.round(b / a),
          Math.min(1, a / n / 255)
        ]);
      }
    }

    count = tmp.length;
    hx = new Float32Array(count); hy = new Float32Array(count);
    x = new Float32Array(count);  y = new Float32Array(count);
    vx = new Float32Array(count); vy = new Float32Array(count);
    spring = new Float32Array(count); damp = new Float32Array(count);
    mass = new Float32Array(count);   phase = new Float32Array(count);
    isActive = new Uint8Array(count);
    colors = new Array(count);
    activeList = [];

    for (let i = 0; i < count; i++) {
      const p = tmp[i];
      hx[i] = x[i] = p[0]; hy[i] = y[i] = p[1];
      colors[i] = `rgba(${p[2]},${p[3]},${p[4]},${p[5].toFixed(2)})`;
      mass[i]   = 0.65 + Math.random() * 0.7;                    // light dust ↔ heavier grains
      spring[i] = SPRING_MIN + Math.random() * (SPRING_MAX - SPRING_MIN);
      damp[i]   = DAMP_MIN + Math.random() * (DAMP_MAX - DAMP_MIN);
      phase[i]  = Math.random() * Math.PI * 2;
    }

    syncFloat();
    drawRest();
    if (!ready) { ready = true; mark.classList.add('has-particles'); }
    wake();
  }

  // keep the canvas bobbing in sync with the original <img> float animation
  function syncFloat() {
    try {
      const a = img.getAnimations && img.getAnimations().find(an => an.animationName === 'fl');
      if (a && a.currentTime != null) {
        canvas.style.animationDelay = `-${Number(a.currentTime)}ms`;
      }
    } catch (_) { /* purely cosmetic */ }
  }

  function drawRest() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
  }

  /* ---------- pointer ---------- */
  function onMove(e) {
    pointer.cx = e.clientX; pointer.cy = e.clientY;
    pointer.has = true;
    pointer.inside = true;
    wake();
  }
  function onLeave() { pointer.inside = false; pointer.vx = pointer.vy = 0; wake(); }

  const cap = { passive: true, capture: true };
  window.addEventListener('pointermove', onMove, cap);
  window.addEventListener('mousemove', onMove, cap);          // belt and braces for older engines
  window.addEventListener('pointerdown', onMove, cap);
  document.documentElement.addEventListener('pointerleave', onLeave);
  document.addEventListener('mouseleave', onLeave);
  window.addEventListener('blur', onLeave);
  window.addEventListener('pointerup', e => { if (e.pointerType === 'touch') onLeave(); }, cap);
  window.addEventListener('pointercancel', onLeave);

  /* ---------- simulation ---------- */
  function wake() {
    if (!raf && ready && visible) { lastT = 0; raf = requestAnimationFrame(frame); }
  }

  function frame(t) {
    raf = 0;
    if (!ready) return;
    const dt = lastT ? Math.min(t - lastT, 40) : 16.67;
    lastT = t;
    const k = dt / 16.667;                                       // frame-rate independent

    // pointer position in canvas space (recomputed each frame: mark has parallax + float)
    let px = 0, py = 0, near = false;
    if (pointer.has && pointer.inside) {
      const r = canvas.getBoundingClientRect();
      const sx = cssW / (r.width || cssW), sy = cssH / (r.height || cssH);
      px = (pointer.cx - r.left) * sx;
      py = (pointer.cy - r.top) * sy;
      near = px > -radius && py > -radius && px < cssW + radius && py < cssH + radius;

      if (pointer.px !== undefined && pointer.moved) {
        const rvx = (px - pointer.px) / k, rvy = (py - pointer.py) / k;
        pointer.vx += (rvx - pointer.vx) * 0.35;
        pointer.vy += (rvy - pointer.vy) * 0.35;
      }
      pointer.px = px; pointer.py = py; pointer.moved = true;
    } else {
      pointer.moved = false;
      pointer.vx *= 0.8; pointer.vy *= 0.8;
    }
    // clamp the pointer velocity so a flick can't launch particles off screen
    const pspeed = Math.hypot(pointer.vx, pointer.vy);
    const maxV = 38;
    const vcx = pspeed > maxV ? pointer.vx * maxV / pspeed : pointer.vx;
    const vcy = pspeed > maxV ? pointer.vy * maxV / pspeed : pointer.vy;
    const boost = 1 + Math.min(pspeed, 30) / 18;                 // faster hand → stronger push

    const R = radius, R2 = R * R;

    // recruit particles that the pointer is now touching
    if (near) {
      for (let i = 0; i < count; i++) {
        if (isActive[i]) continue;
        const dx = hx[i] - px, dy = hy[i] - py;
        if (dx * dx + dy * dy < R2) { isActive[i] = 1; activeList.push(i); }
      }
    }

    // integrate
    const time = t * 0.001;
    let w = 0;
    for (let n = 0; n < activeList.length; n++) {
      const i = activeList[n];
      let ax = 0, ay = 0;

      if (near) {
        const dx = x[i] - px, dy = y[i] - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 0.001;
          const f = 1 - d / R;
          const f2 = f * f;
          const nx = dx / d, ny = dy / d;
          const m = 1 / mass[i];
          // outward push + curl + hand-drag
          ax += (nx * PUSH * boost + -ny * SWIRL * Math.sin(phase[i])) * f2 * m;
          ay += (ny * PUSH * boost +  nx * SWIRL * Math.sin(phase[i])) * f2 * m;
          ax += vcx * DRAG * f2 * m * 0.12;
          ay += vcy * DRAG * f2 * m * 0.12;
        }
      }

      // spring back to the original pixel
      const ox = hx[i] - x[i], oy = hy[i] - y[i];
      ax += ox * spring[i];
      ay += oy * spring[i];

      // faint drifting turbulence on loose particles (dust in air)
      const loose = Math.min(Math.hypot(ox, oy) / 40, 1);
      if (loose > 0) {
        ax += Math.sin(time * 2.1 + phase[i]) * 0.035 * loose;
        ay += Math.cos(time * 1.7 + phase[i] * 1.3) * 0.035 * loose;
      }

      vx[i] = (vx[i] + ax * k) * Math.pow(damp[i], k);
      vy[i] = (vy[i] + ay * k) * Math.pow(damp[i], k);
      x[i] += vx[i] * k;
      y[i] += vy[i] * k;

      // settled? snap home and retire from the simulation
      const ex = hx[i] - x[i], ey = hy[i] - y[i];
      if (Math.abs(ex) < SETTLE_DIST && Math.abs(ey) < SETTLE_DIST &&
          Math.abs(vx[i]) < SETTLE_SPEED && Math.abs(vy[i]) < SETTLE_SPEED &&
          !(near && (hx[i] - px) ** 2 + (hy[i] - py) ** 2 < R2)) {
        x[i] = hx[i]; y[i] = hy[i]; vx[i] = vy[i] = 0; isActive[i] = 0;
      } else {
        activeList[w++] = i;
      }
    }
    activeList.length = w;

    render();

    if (activeList.length || (pointer.inside && near)) raf = requestAnimationFrame(frame);
    else { drawRest(); lastT = 0; }
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    if (!activeList.length) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // punch out the home pixels of particles that have left
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    const hole = cell + 0.6;
    for (let n = 0; n < activeList.length; n++) {
      const i = activeList[n];
      ctx.fillRect(hx[i] - hole / 2, hy[i] - hole / 2, hole, hole);
    }

    // draw the loose particles at their live positions
    ctx.globalCompositeOperation = 'source-over';
    for (let n = 0; n < activeList.length; n++) {
      const i = activeList[n];
      const dx = x[i] - hx[i], dy = y[i] - hy[i];
      const disp = Math.sqrt(dx * dx + dy * dy);
      // as they scatter they get a little smaller and dimmer, like dust receding
      const s = cell * (1 - Math.min(disp / 140, 0.35) * (0.6 + 0.4 * mass[i] / 1.35));
      ctx.globalAlpha = 1 - Math.min(disp / 220, 0.45);
      ctx.fillStyle = colors[i];
      ctx.fillRect(x[i] - s / 2, y[i] - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- lifecycle ---------- */
  img.addEventListener('load', build, { once: true });
  if (img.complete) build();

  if ('ResizeObserver' in window) {
    let rt = 0, lw = 0, lh = 0;
    new ResizeObserver(() => {
      const w = mark.offsetWidth, h = mark.offsetHeight;
      if (w === lw && h === lh) return;
      lw = w; lh = h;
      clearTimeout(rt); rt = setTimeout(build, 120);
    }).observe(mark);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) wake();
    }).observe(mark);
  }
})();
