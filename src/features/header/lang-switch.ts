// The language seal(s). A seal shows where a click will take you — 杨 on the English page, A on the Chinese one —
// so its glyph comes from the dictionary (`switch.glyph`) and is swapped by the i18n runtime with everything else.
// The seal is a link that works without script (Seal.astro). This module makes a plain click switch in place instead,
// and keeps the seal's own `lang` (for screen readers and fonts) and address pointing at the other language.
import { chooseHref, htmlLang } from '@/content/i18n';
import { lang, setLang } from '@/platform/i18n';

export function initLangSwitch(root: ParentNode = document): void {
  const seals = [...root.querySelectorAll<HTMLAnchorElement>('[data-lang-switch]')];
  if (seals.length === 0) return;

  const sync = (): void => {
    // The glyph is in the *other* language, so the seal is marked with the language it leads to.
    const target = lang.get() === 'en' ? 'zh' : 'en';
    for (const seal of seals) {
      seal.lang = seal.hreflang = htmlLang[target];
      seal.href = chooseHref(target);
    }
  };

  for (const seal of seals) {
    seal.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab or window: let the link do it
      e.preventDefault();
      setLang(lang.get() === 'en' ? 'zh' : 'en');
    });
  }
  lang.subscribe(sync);
  sync();
}
