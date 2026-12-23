type Model = { h: number; W1: Float32Array; b1: Float32Array; W2: Float32Array; b2: number; samples: { digit: number; px: Uint8Array }[] };

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const int16 = (m: { scale: number; data: string }) => Float32Array.from(new Int16Array(bytes(m.data).buffer), (v) => v * m.scale);

async function load(url: string): Promise<Model> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`weights: ${res.status}`);
  const j = await res.json();
  return { h: j.hidden, W1: int16(j.W1), b1: int16(j.b1), W2: int16(j.W2), b2: j.b2, samples: j.samples.map((s: { digit: number; px: string }) => ({ digit: s.digit, px: bytes(s.px) })) };
}

/** The forward pass from the repository: tanh hidden layer, sigmoid output. Returns P(even). */
export function forward(m: Model, x: Float32Array) {
  let z2 = m.b2;
  for (let j = 0; j < m.h; j++) {
    let z = m.b1[j];
    for (let i = 0; i < 784; i++) if (x[i]) z += x[i] * m.W1[i * m.h + j];
    z2 += Math.tanh(z) * m.W2[j];
  }
  return 1 / (1 + Math.exp(-z2));
}

/** MNIST-style preparation: fit the ink in 20x20, then centre it by mass in 28x28. */
function prepare(src: HTMLCanvasElement): Float32Array | null {
  const n = src.width, d = src.getContext('2d')!.getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4] > 30) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, s = 20 / Math.max(bw, bh);
  const paint = (dx: number, dy: number) => {
    const c = document.createElement('canvas'); c.width = c.height = 28;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#000'; g.fillRect(0, 0, 28, 28); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(src, x0, y0, bw, bh, 14 - bw * s / 2 + dx, 14 - bh * s / 2 + dy, bw * s, bh * s);
    const p = g.getImageData(0, 0, 28, 28).data;
    return Float32Array.from({ length: 784 }, (_, i) => p[i * 4] / 255);
  };
  const a = paint(0, 0);
  let m = 0, mx = 0, my = 0;
  a.forEach((v, i) => { m += v; mx += v * (i % 28); my += v * Math.floor(i / 28); });
  return paint(Math.round(14 - mx / m), Math.round(14 - my / m));
}

export function parity(root: HTMLElement) {
  const pad = root.querySelector<HTMLCanvasElement>('[data-pad]')!;
  const seen = root.querySelector<HTMLCanvasElement>('[data-seen]')!;
  const answer = root.querySelector<HTMLElement>('[data-answer]')!;
  const detail = root.querySelector<HTMLElement>('[data-detail]')!;
  const sampleBtn = root.querySelector<HTMLButtonElement>('[data-sample]')!;
  const clearBtn = root.querySelector<HTMLButtonElement>('[data-clear]')!;
  const g = pad.getContext('2d', { willReadFrequently: true })!;
  let model: Model | null = null, next = 0, from: [number, number] | null = null;

  function clear() {
    g.fillStyle = '#000'; g.fillRect(0, 0, pad.width, pad.height);
    const s = seen.getContext('2d')!; s.fillStyle = '#000'; s.fillRect(0, 0, 28, 28);
    answer.textContent = 'Draw a digit'; detail.textContent = '';
  }
  function show(x: Float32Array, truth?: number) {
    const img = new ImageData(28, 28);
    x.forEach((v, i) => { img.data.set([v * 255, v * 255, v * 255, 255], i * 4); });
    seen.getContext('2d')!.putImageData(img, 0, 0);
    if (!model) return;
    const p = forward(model, x), even = p > 0.5, sure = Math.min(99.9, 100 * Math.max(p, 1 - p));
    answer.textContent = even ? 'Even' : 'Odd';
    detail.textContent = `${sure.toFixed(1)}% sure.` + (truth === undefined ? '' : ` The test image is a ${truth}, so that is ${even === (truth % 2 === 0) ? 'right' : 'wrong'}.`);
  }
  const at = (e: PointerEvent): [number, number] => { const b = pad.getBoundingClientRect(); return [(e.clientX - b.left) * pad.width / b.width, (e.clientY - b.top) * pad.height / b.height]; };
  function line(a: [number, number], b: [number, number]) {
    g.strokeStyle = '#fff'; g.lineWidth = 22; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + 0.01, b[1]); g.stroke();
  }
  let fresh = true;
  pad.addEventListener('pointerdown', (e) => {
    if (fresh) clear();
    fresh = false; pad.setPointerCapture(e.pointerId); from = at(e); line(from, from);
  });
  pad.addEventListener('pointermove', (e) => { if (from) { const p = at(e); line(from, p); from = p; } });
  const end = () => { if (!from) return; from = null; const x = prepare(pad); if (x) show(x); };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  clearBtn.addEventListener('click', () => { clear(); fresh = false; });
  sampleBtn.addEventListener('click', () => sample());
  function sample() {
    if (!model) return;
    const s = model.samples[next++ % model.samples.length], x = Float32Array.from(s.px, (v) => v / 255);
    show(x, s.digit);
    g.imageSmoothingEnabled = false; g.drawImage(seen, 0, 0, pad.width, pad.height); fresh = true;
  }

  clear();
  answer.textContent = 'Loading the weights';
  sampleBtn.disabled = true;
  load(document.documentElement.dataset.base + 'data/parity.json').then(
    (m) => { model = m; sampleBtn.disabled = false; const x = fresh ? null : prepare(pad); x ? show(x) : sample(); },
    () => { answer.textContent = 'The weights did not load'; detail.textContent = 'Reload the page to try again.'; },
  );
}
