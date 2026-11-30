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
  const source = document.createElement('canvas');
  const sctx = source.getContext('2d', { willReadFrequently: true });
  let particles = [];
  let active = false;
  let raf = 0;
  let width = 0, height = 0, dpr = 1;

  function build() {
    const rect = mark.getBoundingClientRect();
    if (!rect.width || !rect.height || !img.complete || !img.naturalWidth) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawW = width * 0.78;
    const drawH = drawW * img.naturalHeight / img.naturalWidth;
    const left = (width - drawW) / 2;
    const top = (height - drawH) / 2;
    source.width = img.naturalWidth;
    source.height = img.naturalHeight;
    sctx.clearRect(0, 0, source.width, source.height);
    sctx.drawImage(img, 0, 0);
    const data = sctx.getImageData(0, 0, source.width, source.height).data;
    particles = [];
    const step = Math.max(2, Math.round(img.naturalWidth / 150));
    for (let y = 0; y < source.height; y += step) {
      for (let x = 0; x < source.width; x += step) {
        const i = (y * source.width + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        const brightness = (r + g + b) / 3;
        if (a < 100 || brightness < 48) continue;
        const px = left + x / source.width * drawW;
        const py = top + y / source.height * drawH;
        particles.push({ x: px, y: py, tx: px, ty: py, ox: px, oy: py,
          vx: (Math.random() - .5) * 2, vy: (Math.random() - .5) * 2,
          size: .65 + Math.random() * 1.05,
          color: `rgba(${Math.min(255,r+20)},${Math.min(255,g+35)},255,${.55 + Math.random()*.4})`,
          phase: Math.random() * Math.PI * 2 });
      }
    }
    paint(0);
  }

  function paint(t) {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      if (active) {
        p.vx += (p.x - p.tx) * .0009;
        p.vy += (p.y - p.ty) * .0009;
        p.vx += (p.x - p.ox) * .000025;
        p.vy += (p.y - p.oy) * .000025;
        p.vx *= .985; p.vy *= .985;
        p.tx += p.vx; p.ty += p.vy;
        const dx = p.tx - p.x, dy = p.ty - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 115) { const k = (115 - dist) / 115; p.tx += (dx / (dist || 1)) * k * .9; p.ty += (dy / (dist || 1)) * k * .9; }
      } else {
        p.tx += (p.x - p.tx) * .105;
        p.ty += (p.y - p.ty) * .105;
        p.vx *= .82; p.vy *= .82;
      }
      const alpha = active ? .9 : Math.max(.15, 1 - Math.hypot(p.x-p.tx,p.y-p.ty)/170);
      ctx.fillStyle = p.color.replace(/,[\d.]+\)$/, `,${alpha})`);
      ctx.shadowBlur = active ? 7 : 2;
      ctx.shadowColor = 'rgba(20,160,255,.75)';
      ctx.beginPath(); ctx.arc(p.tx, p.ty, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (active || particles.some(p => Math.abs(p.tx-p.x)>.4 || Math.abs(p.ty-p.y)>.4)) raf = requestAnimationFrame(paint);
    else raf = 0;
  }

  function setActive(value) {
    active = value;
    mark.classList.toggle('is-dispersing', value);
    if (value) {
      for (const p of particles) {
        const angle = Math.random() * Math.PI * 2;
        const distance = 45 + Math.random() * 125;
        p.tx = p.x + Math.cos(angle) * distance;
        p.ty = p.y + Math.sin(angle) * distance;
        p.vx = Math.cos(angle) * (1 + Math.random() * 2);
        p.vy = Math.sin(angle) * (1 + Math.random() * 2);
      }
    }
    if (!raf) raf = requestAnimationFrame(paint);
  }

  img.addEventListener('load', build, { once: true });
  if (img.complete) build();
  mark.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') setActive(true); });
  mark.addEventListener('pointerleave', () => setActive(false));
  mark.addEventListener('focusin', () => setActive(true));
  mark.addEventListener('focusout', () => setActive(false));
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (!active) build(); }).observe(mark);
})();
