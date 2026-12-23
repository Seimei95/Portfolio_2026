/** Port of Mian's offline mode: score each sentence by the sum of its TF-IDF weights, keep the top few in order. */
export function summarize(text: string, keep: number): { sentence: string; picked: boolean }[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  const sentences = clean.match(/[^.!?]+[.!?]+["')\]]*(?=\s|$)|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  const docs = sentences.map((s) => s.toLowerCase().replace(/\d+/g, ' ').match(/[\p{L}\p{N}_]{2,}/gu) ?? []);
  const df = new Map<string, number>();
  docs.forEach((d) => new Set(d).forEach((t) => df.set(t, (df.get(t) ?? 0) + 1)));
  const scores = docs.map((d) => {
    const tf = new Map<string, number>();
    d.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + 1));
    const v = [...tf].map(([t, n]) => n * (Math.log((1 + docs.length) / (1 + df.get(t)!)) + 1));
    const norm = Math.hypot(...v) || 1;
    return v.reduce((s, x) => s + x / norm, 0);
  });
  const top = new Set(scores.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).slice(0, keep).map(([, i]) => i));
  return sentences.map((sentence, i) => ({ sentence, picked: top.has(i) }));
}

export function summary(root: HTMLElement) {
  const text = root.querySelector<HTMLTextAreaElement>('textarea')!;
  const out = root.querySelector<HTMLElement>('[data-out]')!;
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const sizes = root.querySelectorAll<HTMLButtonElement>('[data-keep]');
  const original = text.value;
  let keep = 2;
  function run() {
    const all = summarize(text.value, keep), picked = all.filter((s) => s.picked);
    out.textContent = picked.map((s) => s.sentence).join(' ') || 'Paste some text to summarize.';
    count.textContent = all.length ? `Kept ${picked.length} of ${all.length} sentences.` : '';
  }
  sizes.forEach((b) => b.addEventListener('click', () => { keep = Number(b.dataset.keep); sizes.forEach((o) => o.setAttribute('aria-pressed', String(o === b))); run(); }));
  text.addEventListener('input', run);
  root.querySelector('[data-restore]')!.addEventListener('click', () => { text.value = original; run(); });
  run();
}
