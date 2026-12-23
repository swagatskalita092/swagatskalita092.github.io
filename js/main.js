document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

{
  const nav = document.querySelector('.nav');
  const menu = nav.querySelector('.menu');
  const set = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.querySelectorAll('li a').forEach((a) => a.addEventListener('click', () => set(false)));
}

// The court. On the home page every ball is a request that has to land on a
// running server. Knock one out and the balls on their way to it change course.
// On the other pages a few balls just bounce along the baseline.
{
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const servers = [...document.querySelectorAll('.servers button')].map((el, i) => ({ el, name: `Server ${i + 1}`, up: true, x: 0 }));
  const count = document.querySelector('#served');
  const say = document.querySelector('#say');
  const pause = document.querySelector('#pause');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const copy = document.querySelector('.hero-text');
  let quiet = null; // where the words are: balls fade there
  let W = 0, H = 0, ground = 0, balls = [], served = 0, running = !calm, seen = true, last = 0, next = 0, frame = 0;

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const box = canvas.getBoundingClientRect();
    W = box.width; H = box.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ground = H - 12;
    for (const s of servers) {
      const b = s.el.getBoundingClientRect();
      s.x = b.left - box.left + b.width / 2;
      ground = b.top - box.top;
    }
    if (copy) { const c = copy.getBoundingClientRect(); quiet = { r: Math.min(c.right, c.left + 580) - box.left + 20, t: c.top - box.top, b: c.bottom - box.top }; }
    draw();
  };

  const target = () => { const up = servers.filter((s) => s.up); return up[Math.floor(Math.random() * up.length)]; };
  const serve = (y = -10) => {
    if (servers.length) balls.push({ x: Math.random() * W, y, vx: 0, r: 6, to: target() });
    else balls.push({ x: -10, y: ground - 40 - Math.random() * 60, vx: 70 + Math.random() * 60, vy: 0, r: 7 });
  };

  const step = (dt) => {
    next -= dt;
    if (next <= 0) { serve(); next = servers.length ? 0.34 : 1.5; }
    balls = balls.filter((b) => {
      if (!servers.length) {
        b.vy += 420 * dt; b.y += b.vy * dt; b.x += b.vx * dt;
        if (b.y > ground - b.r) { b.y = ground - b.r; b.vy = -Math.max(130, Math.abs(b.vy) * 0.86); }
        return b.x < W + 20;
      }
      if (!b.to.up) b.to = target();
      const left = Math.max(ground - b.y, 1);
      const vy = 95 + 60 * (b.y / ground);
      b.vx += ((b.to.x - b.x) * vy / left - b.vx) * Math.min(1, dt * 5);
      b.x += b.vx * dt; b.y += vy * dt;
      if (b.y < ground - b.r) return true;
      served += 1; count.textContent = served;
      b.to.el.classList.add('hit'); setTimeout(() => b.to.el.classList.remove('hit'), 110);
      return false;
    });
  };

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // court lines
    ctx.strokeStyle = 'rgba(255,255,255,.17)'; ctx.lineWidth = 3; ctx.beginPath();
    const m = Math.max(24, (W - 1160) / 2) - 14;
    ctx.moveTo(m, 0); ctx.lineTo(m, ground); ctx.moveTo(W - m, 0); ctx.lineTo(W - m, ground);
    if (servers.length) { if (W > 820) { ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, ground); ctx.moveTo(W / 2, ground * 0.46); ctx.lineTo(W - m, ground * 0.46); } }
    else { ctx.moveTo(0, ground); ctx.lineTo(W, ground); }
    ctx.stroke();
    for (const b of balls) {
      ctx.globalAlpha = quiet && b.x < quiet.r && b.y > quiet.t && b.y < quiet.b ? 0.22 : 1;
      ctx.fillStyle = 'rgba(12,32,92,.35)'; ctx.beginPath(); ctx.arc(b.x + 5, b.y + 6, b.r, 0, 7); ctx.fill();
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

  const label = (s) => { s.el.textContent = s.up ? s.name : `${s.name}: down`; s.el.classList.toggle('down', !s.up); s.el.setAttribute('aria-pressed', !s.up); };
  const recover = (s) => { clearTimeout(s.timer); s.up = true; label(s); };
  for (const s of servers) {
    s.el.addEventListener('click', () => {
      if (!s.up) { recover(s); say.textContent = `${s.name} is back.`; return; }
      if (servers.filter((o) => o.up).length === 1) { say.textContent = `${s.name} is the last one standing. Bring another back first.`; return; }
      s.up = false; label(s);
      say.textContent = `${s.name} is down. The others take its requests.`;
      s.timer = setTimeout(() => { recover(s); say.textContent = `${s.name} is back.`; }, 9000);
    });
  }
  const pauseLabel = () => { if (pause) pause.textContent = running ? 'Pause' : 'Play'; };
  pause?.addEventListener('click', () => { running = !running; pauseLabel(); go(); });
  pauseLabel();

  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; go(); }).observe(canvas);
  document.addEventListener('visibilitychange', go);
  document.fonts?.ready.then(size);
  size();
  for (let i = 0; i < 9; i += 1) { serve(servers.length ? Math.random() * ground * 0.9 : undefined); if (!servers.length) balls[i].x = Math.random() * W; if (!servers.length && i === 4) break; }
  for (const b of balls) if (b.to) b.x += (b.to.x - b.x) * (b.y / ground);
  draw(); go();
}
