document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

{
  const nav = document.querySelector('.nav');
  const menu = nav.querySelector('.menu');
  const set = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.querySelectorAll('li a').forEach((a) => a.addEventListener('click', () => set(false)));
}

// The background: a few tennis balls bouncing along the baseline of a hard court.
{
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const copy = document.querySelector('.hero-text');
  const pause = document.querySelector('#pause');
  let quiet = null; // where the words are: balls fade there
  let W = 0, H = 0, ground = 0, balls = [], seen = true, last = 0, next = 0, frame = 0;
  let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const box = canvas.getBoundingClientRect();
    W = box.width; H = box.height; ground = H - 14;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (copy) {
      const c = copy.getBoundingClientRect();
      quiet = { r: Math.min(c.right, c.left + 580) - box.left + 20, t: c.top - box.top, b: c.bottom - box.top - 24 };
    }
    draw();
  };

  // Each ball keeps its bounce height, so the motion stays even.
  const serve = (x = -12) => {
    const top = copy ? H * (0.18 + Math.random() * 0.42) : 40 + Math.random() * 60;
    balls.push({ x, y: ground - Math.random() * top, vx: 55 + Math.random() * 55, vy: 0, lift: Math.sqrt(2 * 300 * top), r: copy ? 7 + Math.random() * 3 : 7 });
  };

  const step = (dt) => {
    next -= dt;
    if (next <= 0) { serve(); next = copy ? 1.8 : 1.6; }
    balls = balls.filter((b) => {
      b.vy += 300 * dt; b.y += b.vy * dt; b.x += b.vx * dt;
      if (b.y > ground - b.r) { b.y = ground - b.r; b.vy = -b.lift; }
      return b.x < W + 20;
    });
  };

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.17)'; ctx.lineWidth = 3; ctx.beginPath();
    const m = Math.max(24, (W - 1160) / 2) - 14;
    ctx.moveTo(m, 0); ctx.lineTo(m, ground); ctx.moveTo(W - m, 0); ctx.lineTo(W - m, ground);
    if (copy && W > 820) { ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, ground); ctx.moveTo(W / 2, ground * 0.5); ctx.lineTo(W - m, ground * 0.5); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(W, ground); ctx.stroke();
    for (const b of balls) {
      ctx.globalAlpha = quiet && b.x < quiet.r && b.y > quiet.t && b.y < quiet.b ? 0.22 : 1;
      const far = Math.min(1, (ground - b.y) / (H * 0.6)); // the shadow shrinks as the ball rises
      ctx.fillStyle = 'rgba(12,32,92,.4)'; ctx.beginPath(); ctx.ellipse(b.x, ground + 2, b.r * (1.2 - far * 0.7), 3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e2f04b'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tick = (t) => {
    frame = 0;
    if (!running || !seen || document.hidden) return;
    step(Math.min((t - last) / 1000, 0.05)); last = t; draw();
    frame = requestAnimationFrame(tick);
  };
  const go = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const label = () => { pause.textContent = running ? 'Pause animation' : 'Play animation'; };
  pause.addEventListener('click', () => { running = !running; label(); go(); });
  label();

  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; go(); }).observe(canvas);
  document.addEventListener('visibilitychange', go);
  document.fonts?.ready.then(size);
  size();
  for (let i = 0; i < 6; i += 1) serve((i + Math.random()) * W / 6);
  draw(); go();
}
