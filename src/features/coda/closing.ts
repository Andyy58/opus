// The line under the Coda's links is one of a few (the dictionaries' `coda.closing`), chosen afresh at each visit.
// The markup carries the first; this swaps in the one chosen before the Coda has been seen, and the language switch
// then keeps to it.
import type { Key } from '@/content/i18n';
import { list, t } from '@/platform/i18n';

export function initClosing(): void {
  const line = document.querySelector<HTMLElement>('[data-closing]');
  const count = list('coda.closing').length;
  if (!line || count < 2) return;
  const key = `coda.closing.${Math.floor(Math.random() * count)}` as Key;
  line.dataset['i18n'] = key;
  line.textContent = t(key);
}
