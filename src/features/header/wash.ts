// The colour tag's slider (docs/design.md § Header, § Colour). Once the page is in full colour the tag is a button
// that opens a slider for how much of the background wash to show; the page's other colour is left alone. The level
// itself lives in the stage (washLevel, remembered there). Escape, a press outside or focus moving on closes it, and
// it closes itself if the page ever loses its colour again.
import { htmlLang } from '@/content/i18n';
import { lang } from '@/platform/i18n';
import { bloom, setWashLevel, washLevel } from '@/stage';

export function initWashControl(root: HTMLElement | null): void {
  const button = root?.querySelector<HTMLButtonElement>('[data-wash-toggle]');
  const range = root?.querySelector<HTMLInputElement>('input[type="range"]');
  const value = root?.querySelector<HTMLElement>('[data-wash-value]');
  if (!root || !button || !range) return;

  const isOpen = (): boolean => root.classList.contains('open');
  const setOpen = (open: boolean, returnFocus = false): void => {
    if (open === isOpen()) return;
    root.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    // The arrow keys move the slider as soon as it is open.
    if (open) range.focus();
    else if (returnFocus) button.focus();
  };

  const show = (): void => {
    const v = washLevel.get();
    const text = new Intl.NumberFormat(htmlLang[lang.get()], { style: 'percent' }).format(v);
    range.value = String(Math.round(v * 100));
    range.style.setProperty('--f', v.toFixed(2));
    range.setAttribute('aria-valuetext', text);
    if (value) value.textContent = text;
  };
  range.addEventListener('input', () => setWashLevel(Number(range.value) / 100));
  washLevel.subscribe(show);
  lang.subscribe(show);
  show();

  const ready = (v: number): void => {
    const full = v >= 1;
    if (full === !button.disabled) return;
    button.disabled = !full;
    root.classList.toggle('ready', full);
    if (!full) setOpen(false);
  };
  ready(bloom.get());
  bloom.subscribe(ready);

  const outside = (target: EventTarget | null): boolean => target instanceof Node && !root.contains(target);
  button.addEventListener('click', () => setOpen(!isOpen()));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) setOpen(false, true);
  });
  root.addEventListener('focusout', (e) => {
    if (outside(e.relatedTarget)) setOpen(false);
  });
  addEventListener('pointerdown', (e) => {
    if (outside(e.target)) setOpen(false);
  });
}
