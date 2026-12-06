// Where the reader is, shown in the header (docs/design.md § Header): the name joins the mark once the hero title
// has left the top of the screen, the marking of the movement being read follows the reader, and the nav highlights
// that movement. Intersection observers only; nothing listens to scroll.
//
// Markup: [data-header-id] (gets .away), [data-header-mark] (the marking), [data-nav="<id>"] (nav links),
// [data-hero-title] (the hero's <h1>), sections with data-movement="<id>" and optional data-mark-lang.
import type { Key } from '@/content/i18n';
import { t } from '@/platform/i18n';

/** Height of the header band the title must clear before the name appears (the prototype's 76 px). */
const HEADER = 76;
/** The marking fades out, changes, then fades back in. */
const FADE_MS = 240;

function watchName(): void {
  const id = document.querySelector<HTMLElement>('[data-header-id]');
  const title = document.querySelector<HTMLElement>('[data-hero-title]');
  if (!id || !title) return;
  new IntersectionObserver(
    ([entry]) => {
      if (entry) id.classList.toggle('away', !entry.isIntersecting && entry.boundingClientRect.top < HEADER);
    },
    { rootMargin: `-${HEADER}px 0px 0px 0px` },
  ).observe(title);
}

function watchMovements(): void {
  const sections = [...document.querySelectorAll<HTMLElement>('[data-movement]')];
  const links = [...document.querySelectorAll<HTMLElement>('[data-nav]')];
  const mark = document.querySelector<HTMLElement>('[data-header-mark]');
  let current: string | undefined;
  let timer = 0;

  const show = (section: HTMLElement): void => {
    const id = section.dataset['movement'];
    if (!id || id === current) return;
    current = id;
    for (const link of links) {
      if (link.dataset['nav'] === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (!mark) return;
    mark.classList.remove('in');
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      // Keyed, so the language switch re-renders it with everything else.
      const key = `marks.${id}` as Key;
      const text = t(key);
      mark.dataset['i18n'] = key;
      mark.textContent = text;
      const markLang = section.dataset['markLang'];
      if (markLang) mark.lang = markLang;
      else mark.removeAttribute('lang');
      mark.classList.toggle('in', text !== '');
    }, FADE_MS);
  };

  // A thin band across the middle of the screen: the section crossing it is the one being read.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) show(entry.target as HTMLElement);
    },
    { rootMargin: '-50% 0px -49% 0px' },
  );
  for (const section of sections) observer.observe(section);
}

export function initHeader(): void {
  watchName();
  watchMovements();
}
