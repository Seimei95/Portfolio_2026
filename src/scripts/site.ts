import { crossing } from './crossing';
import { noise } from './noise';
import { parity } from './parity';
import { bytes } from './bytes';
import { summary } from './summary';
import { signals } from './signals';

const each = <T extends HTMLElement>(sel: string, fn: (el: T) => void) => document.querySelectorAll<T>(sel).forEach(fn);

each<HTMLCanvasElement>('[data-crossing]', crossing);
each('[data-noise]', noise);
each('[data-parity]', parity);
each('[data-bytes]', bytes);
each('[data-summary]', summary);
each('[data-signals]', signals);

// Work page filter.
each('[data-filters]', (root) => {
  const buttons = root.querySelectorAll<HTMLButtonElement>('button');
  const rows = document.querySelectorAll<HTMLElement>('[data-areas]');
  const count = document.querySelector<HTMLElement>('[data-shown]')!;
  buttons.forEach((b) => b.addEventListener('click', () => {
    buttons.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    let n = 0;
    rows.forEach((r) => { r.hidden = !!b.value && !r.dataset.areas!.split('|').includes(b.value); if (!r.hidden) n++; });
    count.textContent = `${n} project${n === 1 ? '' : 's'}`;
  }));
});

// Copy the email address.
each<HTMLButtonElement>('[data-copy]', (b) => {
  const label = b.textContent!;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy!); b.textContent = 'Copied'; }
    catch { b.textContent = 'Select the address to copy it'; }
    setTimeout(() => (b.textContent = label), 2500);
  });
});
