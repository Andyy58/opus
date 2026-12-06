// The colour meter (docs/design.md § Colour): a small pill at the bottom centre showing how far the page has bloomed
// and how to move it along, plus the same short status on any element marked data-bloom-tag (the header's). At 100%
// it grows its wreath, pops and is gone; if the colour drops again it comes back. Reduced motion: no wreath, it
// simply fades away a few seconds after reaching full colour.
import { htmlLang } from '@/content/i18n';
import { lang, t } from '@/platform/i18n';
import { bloom, reducedMotion } from '@/stage';
import { fillStatus, statusKey, tipKeys } from './status';
import { wreath } from './wreath';

/** Pause after reaching full colour before the wreath starts, and before a reduced-motion meter fades. */
const DELAY = 450;
const DELAY_REDUCED = 3700;

export function startMeter(meter: HTMLElement | null): void {
  const pct = meter?.querySelector<HTMLElement>('[data-meter-pct]');
  const tip = meter?.querySelector<HTMLElement>('[data-meter-tip]');
  const tipLong = tip?.querySelector<HTMLElement>('[data-long]');
  const tipShort = tip?.querySelector<HTMLElement>('[data-short]');
  let timer = 0;
  let cancel: (() => void) | null = null;

  const words = (v: number): void => {
    const status = fillStatus(t(statusKey(v)), v, htmlLang[lang.get()]);
    if (pct) pct.textContent = status;
    for (const tag of document.querySelectorAll<HTMLElement>('[data-bloom-tag]')) tag.textContent = status;
    const keys = tipKeys(v);
    tip?.toggleAttribute('data-empty', !keys);
    if (tipLong) tipLong.textContent = keys ? t(keys.long) : '';
    if (tipShort) tipShort.textContent = keys ? t(keys.short) : '';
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

  // The meter owns these texts; a data-i18n key on them would put a fixed phrase back on a language switch.
  for (const el of document.querySelectorAll('[data-bloom-tag], [data-meter] [data-i18n]')) {
    el.removeAttribute('data-i18n');
  }
  update(bloom.get(), 0);
  bloom.subscribe(update);
  lang.subscribe(() => words(bloom.get()));
}
