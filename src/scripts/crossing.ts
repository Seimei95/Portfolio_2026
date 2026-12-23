type P = { x: number; y: number };
type Forecast = { t: number; p: P; v: P };

const HORIZON = 3; // seconds, as in the CityWalker evaluation
const SPEED = 1.4; // m/s, ordinary walking pace
const STEP = 0.1; // seconds between recorded positions

export function crossing(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const pauseBtn = document.querySelector<HTMLButtonElement>('[data-crossing-pause]')!;
  const resetBtn = document.querySelector<HTMLButtonElement>('[data-crossing-reset]')!;
  const outCv = document.querySelector<HTMLElement>('[data-score-cv]')!;
  const outStill = document.querySelector<HTMLElement>('[data-score-still]')!;

  let w = 0, h = 0, scale = 40; // css pixels, and pixels per metre
  let street = document.createElement('canvas');
  // Waypoints for the unattended walk, as fractions of the canvas.
  const route: [number, number][] = [[0.2, 0.09], [0.56, 0.1], [0.6, 0.9], [0.84, 0.92], [0.62, 0.86], [0.59, 0.12], [0.3, 0.1], [0.12, 0.08]];
  let leg = 0;
  let pos: P = { x: 0, y: 0 }, vel: P = { x: 0, y: 0 };
  let target: P | null = null;
  const keys = new Set<string>();
  let lastInput = -Infinity;
  let time = 0, sinceStep = 0, sinceForecast = 0;
  let track: { t: number; p: P }[] = [];
  let open: Forecast[] = [];
  let checked: { said: P; was: P } | null = null;
  let errors: { cv: number; still: number }[] = [];
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false, running = false, last = 0;

  const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
  const clampToStreet = (p: P): P => ({ x: Math.min(Math.max(p.x, 0.3), w / scale - 0.3), y: Math.min(Math.max(p.y, 0.3), h / scale - 0.3) });

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const first = !w;
    const fx = first ? route[0][0] : pos.x * scale / w, fy = first ? route[0][1] : pos.y * scale / h;
    w = box.width; h = box.height;
    scale = Math.min(Math.max(w / 24, 26), 52);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pos = { x: fx * w / scale, y: fy * h / scale };
    track = []; open = []; checked = null;
    drawStreet(dpr);
    draw();
  }

  function drawStreet(dpr: number) {
    street = document.createElement('canvas');
    street.width = canvas.width; street.height = canvas.height;
    const c = street.getContext('2d')!;
    c.scale(dpr, dpr);
    const walk = h * 0.19;
    c.fillStyle = '#33393a'; c.fillRect(0, 0, w, h);
    // Sidewalks with paving joints and a kerb.
    for (const y of [0, h - walk]) {
      c.fillStyle = '#8d948d'; c.fillRect(0, y, w, walk);
      c.strokeStyle = '#7d847d'; c.lineWidth = 1;
      for (let x = 0; x < w; x += scale * 1.5) { c.beginPath(); c.moveTo(x + 0.5, y); c.lineTo(x + 0.5, y + walk); c.stroke(); }
    }
    c.fillStyle = '#c3c7bd'; c.fillRect(0, walk - 5, w, 5); c.fillRect(0, h - walk, w, 5);
    // Metro Rail runs down the middle of Main Street.
    const mid = h / 2, gauge = Math.min(1.435 * scale, h * 0.13);
    c.fillStyle = '#43494a'; c.fillRect(0, mid - gauge * 0.95, w, gauge * 1.9);
    c.fillStyle = '#a9afa9';
    c.fillRect(0, mid - gauge / 2 - 1.5, w, 3); c.fillRect(0, mid + gauge / 2 - 1.5, w, 3);
    // The crossing.
    const cw = Math.min(4 * scale, w * 0.3), cx = w * 0.59 - cw / 2, bar = (h - 2 * walk) / 15;
    c.fillStyle = '#dfe1da';
    for (let i = 0; i < 7; i++) c.fillRect(cx, walk + bar * (2 * i + 1), cw, bar);
    // Lane arrows would clutter it; stop lines are enough.
    c.fillRect(cx - scale * 0.9, mid + gauge, 6, h / 2 - walk - gauge);
    c.fillRect(cx + cw + scale * 0.9 - 6, walk, 6, h / 2 - walk - gauge);
  }

  function goal(): P | null {
    if (keys.size) {
      const d = { x: 0, y: 0 };
      if (keys.has('ArrowLeft')) d.x -= 1; if (keys.has('ArrowRight')) d.x += 1;
      if (keys.has('ArrowUp')) d.y -= 1; if (keys.has('ArrowDown')) d.y += 1;
      return clampToStreet({ x: pos.x + d.x * 2, y: pos.y + d.y * 2 });
    }
    if (target && time - lastInput < 8) return target;
    target = null;
    const [fx, fy] = route[leg % route.length];
    const p = { x: fx * w / scale, y: fy * h / scale };
    if (dist(p, pos) < 0.4) leg++;
    return p;
  }

  function step(dt: number) {
    time += dt;
    const g = goal();
    let want: P = { x: 0, y: 0 };
    if (g) {
      const d = dist(g, pos);
      if (d > 0.15) { const s = SPEED * Math.min(1, d / 0.6); want = { x: (g.x - pos.x) / d * s, y: (g.y - pos.y) / d * s }; }
    }
    const k = Math.min(1, dt * 5);
    vel = { x: vel.x + (want.x - vel.x) * k, y: vel.y + (want.y - vel.y) * k };
    pos = clampToStreet({ x: pos.x + vel.x * dt, y: pos.y + vel.y * dt });

    sinceStep += dt; sinceForecast += dt;
    if (sinceStep >= STEP) {
      sinceStep = 0;
      track.push({ t: time, p: { ...pos } });
      while (track.length && track[0].t < time - 7) track.shift();
    }
    if (sinceForecast >= 0.5 && track.length > 5) {
      sinceForecast = 0;
      open.push({ t: time, p: { ...pos }, v: measuredVelocity() });
    }
    while (open.length && open[0].t + HORIZON <= time) score(open.shift()!);
  }

  // Velocity from the last half second of observed positions, never from the simulation itself.
  function measuredVelocity(): P {
    const a = track[Math.max(0, track.length - 6)], b = track[track.length - 1];
    if (!a || !b || b.t === a.t) return { x: 0, y: 0 };
    return { x: (b.p.x - a.p.x) / (b.t - a.t), y: (b.p.y - a.p.y) / (b.t - a.t) };
  }

  function score(f: Forecast) {
    const seen = track.filter((s) => s.t > f.t && s.t <= f.t + HORIZON);
    if (!seen.length) return;
    let cv = 0, still = 0;
    for (const s of seen) {
      const dt = s.t - f.t;
      cv += dist({ x: f.p.x + f.v.x * dt, y: f.p.y + f.v.y * dt }, s.p);
      still += dist(f.p, s.p);
    }
    errors.push({ cv: cv / seen.length, still: still / seen.length });
    if (errors.length > 60) errors.shift();
    checked = { said: { x: f.p.x + f.v.x * HORIZON, y: f.p.y + f.v.y * HORIZON }, was: seen[seen.length - 1].p };
    showScore();
  }

  function showScore() {
    const mean = (k: 'cv' | 'still') => errors.reduce((s, e) => s + e[k], 0) / errors.length;
    outCv.textContent = errors.length ? `${mean('cv').toFixed(2)} m` : 'measuring';
    outStill.textContent = errors.length ? `${mean('still').toFixed(2)} m` : 'measuring';
  }

  const px = (p: P): [number, number] => [p.x * scale, p.y * scale];

  function draw() {
    ctx.drawImage(street, 0, 0, w, h);
    ctx.lineCap = 'butt';
    // Where they have been.
    ctx.fillStyle = '#ffffff';
    track.forEach((s, i) => { if (i % 4 === 0) { const [x, y] = px(s.p); ctx.globalAlpha = 0.25 + 0.6 * (i / track.length); ctx.fillRect(x - 2, y - 2, 4, 4); } });
    ctx.globalAlpha = 1;
    // The last forecast that came due, joined to what really happened.
    ctx.font = "600 14px 'Overpass Variable', sans-serif";
    if (checked) {
      const [ax, ay] = px(checked.said), [bx, by] = px(checked.was);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeRect(ax - 5, ay - 5, 10, 10);
    }
    // The current forecast.
    const v = measuredVelocity(), [x, y] = px(pos);
    const [ex, ey] = px({ x: pos.x + v.x * HORIZON, y: pos.y + v.y * HORIZON });
    ctx.strokeStyle = '#ffc52e'; ctx.fillStyle = '#ffc52e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
    for (let s = 1; s <= HORIZON; s++) {
      const [sx, sy] = px({ x: pos.x + v.x * s, y: pos.y + v.y * s });
      ctx.beginPath(); ctx.arc(sx, sy, s === HORIZON ? 7 : 4.5, 0, 7); ctx.fill();
    }
    if (Math.hypot(ex - x, ey - y) > 40) {
      const label = 'in 3 s', tw = ctx.measureText(label).width;
      const lx = Math.min(Math.max(ex + 13, 4), w - tw - 12), ly = Math.min(Math.max(ey, 16), h - 14);
      ctx.fillStyle = '#17201c'; ctx.fillRect(lx - 5, ly - 11, tw + 10, 22);
      ctx.fillStyle = '#ffc52e'; ctx.fillText(label, lx, ly + 6);
    }
    // The person: shoulders turned to face the way they walk, then a head.
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(vel.y, vel.x));
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#17201c'; ctx.beginPath(); ctx.arc(1, 0, 6, 0, 7); ctx.fill();
    ctx.restore();
  }

  function frame(now: number) {
    if (!visible || paused) { running = false; return; }
    step(Math.min((now - last) / 1000, 0.05)); last = now;
    draw();
    requestAnimationFrame(frame);
  }
  function start() {
    if (running || paused || !visible) return;
    running = true; last = performance.now(); requestAnimationFrame(frame);
  }
  function setPaused(value: boolean) { paused = value; pauseBtn.textContent = paused ? 'Play' : 'Pause'; start(); }

  function aim(e: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    target = clampToStreet({ x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale });
    lastInput = time;
  }
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerdown', (e) => { aim(e); if (paused) setPaused(false); });
  canvas.addEventListener('keydown', (e) => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault(); keys.add(e.key); if (paused) setPaused(false);
  });
  canvas.addEventListener('keyup', (e) => keys.delete(e.key));
  canvas.addEventListener('blur', () => keys.clear());
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  resetBtn.addEventListener('click', () => { errors = []; open = []; checked = null; showScore(); draw(); });

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(canvas);
  setPaused(paused);
}
