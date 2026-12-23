import data from '../data/noise.json';

type Corruption = keyof typeof data;
type Classifier = keyof (typeof data)['gaussian'];
type Projection = keyof (typeof data)['gaussian']['svm'];

const series: { id: Projection; name: string; color: string; width: number }[] = [
  { id: 'none', name: 'All 561 features', color: '#7b857f', width: 2 },
  { id: 'pca50', name: 'PCA', color: '#7b857f', width: 2 },
  { id: 'lda5', name: 'LDA', color: '#a63a12', width: 3 },
  { id: 'pca100-lda5', name: 'PCA then LDA', color: '#00573d', width: 4 },
];

export function noise(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('svg')!;
  const range = root.querySelector<HTMLInputElement>('input')!;
  const level = root.querySelector<HTMLElement>('[data-level]')!;
  const rows = root.querySelector<HTMLElement>('tbody')!;
  let corruption: Corruption = 'gaussian', classifier: Classifier = 'svm';

  function draw() {
    const i = Number(range.value), set = data[corruption][classifier];
    level.textContent = `${i * 10}%`;
    range.setAttribute('aria-valuetext', `${i * 10}% corrupted`);
    const w = svg.clientWidth, h = svg.clientHeight, l = 40, r = 14, t = 10, b = 26;
    const x = (k: number) => l + (k / 5) * (w - l - r), y = (v: number) => t + (1 - v / 100) * (h - t - b);
    if (w) {
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      let s = '';
      for (const v of [0, 25, 50, 75, 100]) s += `<path d="M${l} ${y(v)}H${w - r}" stroke="#c3c7bd"/><text x="${l - 8}" y="${y(v) + 5}" text-anchor="end">${v}</text>`;
      for (let k = 0; k < 6; k++) s += `<text x="${x(k)}" y="${h - 4}" text-anchor="middle">${k * 10}%</text>`;
      s += `<path d="M${x(i)} ${t}V${h - b}" stroke="#17201c" stroke-width="1.5"/>`;
      for (const p of series) {
        s += `<path fill="none" stroke="${p.color}" stroke-width="${p.width}" ${p.id === 'pca50' ? 'stroke-dasharray="6 4"' : ''} d="${set[p.id].map((v, k) => `${k ? 'L' : 'M'}${x(k)} ${y(v)}`).join('')}"/>`;
        s += `<circle cx="${x(i)}" cy="${y(set[p.id][i])}" r="5" fill="${p.color}" stroke="#e2e4dd" stroke-width="2"/>`;
      }
      svg.innerHTML = s;
    }
    rows.innerHTML = [...series].sort((a, b) => set[b.id][i] - set[a.id][i]).map((p) =>
      `<tr><td><svg width="26" height="10" aria-hidden="true" class="mr-2 inline-block"><path d="M0 5H26" stroke="${p.color}" stroke-width="${p.width}" ${p.id === 'pca50' ? 'stroke-dasharray="6 4"' : ''}/></svg>${p.name}</td><td class="n">${set[p.id][i].toFixed(1)}%</td></tr>`).join('');
  }

  const press = (attr: string, set: (v: string) => void) => {
    const all = root.querySelectorAll<HTMLButtonElement>(`[${attr}]`);
    all.forEach((btn) => btn.addEventListener('click', () => {
      all.forEach((o) => o.setAttribute('aria-pressed', String(o === btn)));
      set(btn.getAttribute(attr)!); draw();
    }));
  };
  press('data-corruption', (v) => (corruption = v as Corruption));
  press('data-classifier', (v) => (classifier = v as Classifier));
  range.addEventListener('input', draw);
  svg.addEventListener('pointermove', (e) => {
    const box = svg.getBoundingClientRect();
    range.value = String(Math.min(5, Math.max(0, Math.round((e.clientX - box.left - 40) / (box.width - 54) * 5))));
    draw();
  });
  new ResizeObserver(draw).observe(svg);
  draw();
}
