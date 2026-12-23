export function bytes(root: HTMLElement) {
  const input = root.querySelector<HTMLInputElement>('input')!;
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
  const out = root.querySelector<HTMLElement>('[data-out]')!;
  const sample = root.querySelector<HTMLButtonElement>('[data-sample]')!;

  function show(name: string, b: Uint8Array) {
    if (String.fromCharCode(...b.subarray(0, 5)) !== '%PDF-') { out.textContent = `${name} is not a PDF. Choose another file.`; return; }
    if (b.length > 20e6) { out.textContent = `${name} is over 20 MB. Choose a smaller PDF.`; return; }
    // Same layout as the repository: a roughly square image, one grey pixel per byte, zero padded.
    const w = Math.floor(Math.sqrt(b.length)), h = Math.ceil(b.length / w);
    canvas.width = w; canvas.height = h; canvas.hidden = false;
    const img = new ImageData(w, h);
    let sum = 0;
    for (let i = 0; i < w * h; i++) { const v = b[i] ?? 0; sum += v; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    canvas.getContext('2d')!.putImageData(img, 0, 0);
    out.textContent = `${name}: ${b.length.toLocaleString('en-US')} bytes, ${w} by ${h} pixels, average grey ${(sum / (w * h)).toFixed(0)} out of 255.`;
  }
  const read = async (f: File) => show(f.name, new Uint8Array(await f.arrayBuffer()));
  input.addEventListener('change', () => { if (input.files?.[0]) read(input.files[0]); input.value = ''; });
  root.addEventListener('dragover', (e) => e.preventDefault());
  root.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) read(f); });
  sample.addEventListener('click', async () => {
    try {
      const r = await fetch(document.documentElement.dataset.base + 'Jeevan_Ankith_Resume.pdf');
      if (!r.ok) throw new Error();
      show('My resume', new Uint8Array(await r.arrayBuffer()));
    } catch { out.textContent = 'The sample did not load. Choose a PDF of your own.'; }
  });
}
