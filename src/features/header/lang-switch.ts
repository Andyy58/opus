// The language seal(s). A seal shows where a click will take you — 杨 on the English page, A on the Chinese one —
// so its glyph comes from the dictionary (`switch.glyph`) and is swapped by the i18n runtime with everything else.
// This module only wires clicks and keeps the seal's own `lang` right for screen readers and fonts.
import { htmlLang } from '@/content/i18n';
import { lang, setLang } from '@/platform/i18n';

export function initLangSwitch(root: ParentNode = document): void {
  const seals = [...root.querySelectorAll<HTMLElement>('[data-lang-switch]')];
  if (seals.length === 0) return;

  const sync = (): void => {
    // The glyph is in the *other* language, so the seal is marked with the language it leads to.
    const target = lang.get() === 'en' ? 'zh' : 'en';
    for (const seal of seals) seal.lang = htmlLang[target];
  };

  for (const seal of seals) {
    seal.addEventListener('click', () => setLang(lang.get() === 'en' ? 'zh' : 'en'));
  }
  lang.subscribe(sync);
  sync();
}
