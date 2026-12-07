// The colour meter (docs/design.md § Colour): a small pill at the bottom centre showing how far the page has bloomed
// and nothing else, plus the same short status on any element marked data-bloom-tag (the header's). At 100%
// it grows its wreath, pops and is gone; if the colour drops again it comes back. Reduced motion: no wreath, it
// simply fades away a few seconds after reaching full colour.
import { htmlLang, type Key, type Vars } from '@/content/i18n';
import { lang, t } from '@/platform/i18n';
import { bloom, reducedMotion } from '@/stage';
import { percent, statusKey } from './status';
import { wreath } from './wreath';

/** Show `key` (with `vars`) on `el` and leave it keyed for the language switch. */
function keyed(el: HTMLElement, key: Key, vars: Vars): void {
  el.dataset['i18nVars'] = JSON.stringify(vars);
  el.dataset['i18n'] = key;
  el.textContent = t(key, vars);
}

/** Pause after reaching full colour before the wreath starts, and before a reduced-motion meter fades. */
const DELAY = 450;
const DELAY_REDUCED = 3700;

export function startMeter(meter: HTMLElement | null): void {
  const pct = meter?.querySelector<HTMLElement>('[data-meter-pct]');
  let timer = 0;
  let cancel: (() => void) | null = null;

  // The text is keyed (data-i18n + data-i18n-vars) so the language switch re-renders it with everything else;
  // the number is formatted for the current language, so it is re-keyed when the language changes as well.
  const words = (v: number): void => {
    const key = statusKey(v);
    const vars = { n: percent(v, htmlLang[lang.get()]) };
    if (pct) keyed(pct, key, vars);
    for (const tag of document.querySelectorAll<HTMLElement>('[data-bloom-tag]')) keyed(tag, key, vars);
  };

  const reset = (): void => {
    clearTimeout(timer);
    cancel?.();
    cancel = null;
    meter?.classList.remove('full', 'done');
  };

  const full = (m: HTMLElement): void => {
    m.classList.add('full');
    const finish = (): void => m.classList.add('done');
    timer = window.setTimeout(
      () => {
        if (reducedMotion.get()) finish();
        else cancel = wreath(m, finish);
      },
      reducedMotion.get() ? DELAY_REDUCED : DELAY,
    );
  };

  const update = (v: number, was: number): void => {
    words(v);
    if (!meter) return;
    if (was < 1 && v >= 1) full(meter);
    else if (v < 1 && was >= 1) reset();
  };

  update(bloom.get(), 0);
  bloom.subscribe(update);
  lang.subscribe(() => words(bloom.get()));
}
