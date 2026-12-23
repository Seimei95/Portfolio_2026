import data from '../data/signals.json';

const TOP = 150, BOTTOM = 990; // the part of the map, in metres, that holds the four signals

export function signals(root: HTMLElement) {
  const time = root.querySelector<HTMLInputElement>('input')!;
  const clock = root.querySelector<HTMLElement>('[data-clock]')!;
  const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
  const last = data.timer.length - 1;
  let timer = 0;

  function draw() {
    const i = Number(time.value), mins = Math.round(((i + 1) * data.every) / 60 * 2) / 2;
    clock.textContent = `${8 + Math.floor(mins / 60)}:${String(Math.floor(mins % 60)).padStart(2, '0')}`;
    time.setAttribute('aria-valuetext', clock.textContent);
    for (const id of ['timer', 'dqn'] as const) {
      const row = data[id][i], total = row.reduce((a, c) => a + c, 0);
      root.querySelector(`[data-total=${id}]`)!.textContent = `${total} car${total === 1 ? '' : 's'} stopped`;
      const svg = root.querySelector<SVGSVGElement>(`[data-map=${id}]`)!, w = svg.clientWidth, h = svg.clientHeight;
      if (!w) continue;
      const s = h / (BOTTOM - TOP), cx = 235, car = w < 220 ? 7 : 10, per = w < 220 ? 7 : 10;
      const X = (x: number) => w * 0.42 + (x - cx) * s, Y = (y: number) => (y - TOP) * s;
      let out = `<g transform="translate(${w * 0.42 - cx * s} ${-TOP * s}) scale(${s})" fill="none"><path d="${data.roads}" stroke="#8d948d" stroke-width="11"/><path d="${data.rail}" stroke="#33393a" stroke-width="15"/></g>`;
      data.signals.forEach((sig, k) => {
        const x = X(sig.x), y = Y(sig.y), n = row[k], rows = Math.ceil(n / per);
        const label = `${sig.name} ${n}`, wide = Math.max(label.length * 8 + 8, Math.min(n, per) * (car + 2) + 6);
        const left = x + 11 + wide <= w ? x + 11 : x - 11 - wide >= 0 ? x - 11 - wide : w - wide; // keep the label on the map
        out += `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" fill="#ffc52e" stroke="#17201c" stroke-width="2"/>`;
        out += `<rect x="${left}" y="${y - 11}" width="${label.length * 8 + 8}" height="21" fill="#e2e4dd"/><text x="${left + 4}" y="${y + 5}" font-size="14" font-weight="650" fill="#17201c">${label}</text>`;
        if (n) out += `<rect x="${left}" y="${y + 10}" width="${Math.min(n, per) * (car + 2) + 6}" height="${rows * (car + 2) + 6}" fill="#e2e4dd"/>`;
        for (let c = 0; c < n; c++) out += `<rect x="${left + 4 + (c % per) * (car + 2)}" y="${y + 14 + Math.floor(c / per) * (car + 2)}" width="${car}" height="${car}" fill="#a63a12"/>`;
      });
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.innerHTML = out;
    }
  }
  function stop() { clearInterval(timer); timer = 0; play.textContent = 'Play the hour'; }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (Number(time.value) >= last) time.value = '0';
    play.textContent = 'Pause';
    timer = window.setInterval(() => { time.value = String(Number(time.value) + 1); draw(); if (Number(time.value) >= last) stop(); }, 160);
  });
  time.addEventListener('input', () => { if (timer) stop(); draw(); });
  new ResizeObserver(draw).observe(root.querySelector('svg')!);
  draw();
}
