// The programme (docs/design.md § Bottom bar, § Music): a popover opened from the piece's title, listing every piece
// in the registry with the current one marked. Choosing one makes it current (and, with sound on, gives a taste of
// it). A listbox: arrows move, Enter/Space choose, Escape or a click outside closes and focus goes back to the title.
// The options are rendered from the registry by Bar.astro, so a new piece file appears here with no code change.
import { music } from '@/audio';
import { pieceById } from '@/content/pieces';
import { lang, t } from '@/platform/i18n';
import { writeLocalized } from './status';
import type { Announce } from './toast';

/** The taste of a newly chosen piece, ms. */
const TASTE_MS = 2600;

export interface ProgrammeElements {
  trigger: HTMLButtonElement;
  panel: HTMLElement;
  list: HTMLElement;
  announce: Announce;
}

export function startProgramme({ trigger, panel, list, announce }: ProgrammeElements): void {
  const options = (): HTMLElement[] => [...list.querySelectorAll<HTMLElement>('[role="option"]')];
  const isOpen = (): boolean => panel.classList.contains('open');

  const mark = (): void => {
    const id = music.state.get().id;
    for (const o of options()) o.setAttribute('aria-selected', String(o.dataset['id'] === id));
  };

  const words = (): void => {
    for (const el of panel.querySelectorAll<HTMLElement>('[data-piece-text]')) {
      const piece = pieceById(el.closest<HTMLElement>('[data-id]')?.dataset['id'] ?? '');
      const field = el.dataset['pieceText'];
      if (piece && (field === 'title' || field === 'composer' || field === 'subtitle')) {
        writeLocalized(el, piece[field]);
      }
    }
  };

  const focusOption = (o: HTMLElement | undefined): void => {
    if (!o) return;
    for (const x of options()) x.tabIndex = x === o ? 0 : -1;
    o.focus();
  };

  const setOpen = (open: boolean, returnFocus: boolean): void => {
    if (open === isOpen()) return;
    panel.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', String(open));
    if (open) focusOption(options().find((o) => o.getAttribute('aria-selected') === 'true') ?? options()[0]);
    else if (returnFocus) trigger.focus();
  };

  const choose = (id: string): void => {
    const was = music.state.get().id;
    music.use(id);
    const piece = pieceById(id);
    if (id !== was && piece) {
      announce(t('bar.nowUnder', { piece: piece.longTitle[lang.get()] }));
      if (music.soundOn.get()) music.taste(TASTE_MS);
    }
    setOpen(false, true);
  };

  trigger.addEventListener('click', () => setOpen(!isOpen(), false));
  list.addEventListener('click', (e) => {
    const o = e.target instanceof Element ? e.target.closest<HTMLElement>('[role="option"]') : null;
    if (o?.dataset['id']) choose(o.dataset['id']);
  });
  list.addEventListener('keydown', (e) => {
    const all = options();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const go: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 };
    const to = go[e.key];
    if (to !== undefined) {
      e.preventDefault();
      focusOption(all[(to + all.length) % all.length]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const id = all[at]?.dataset['id'];
      if (id) choose(id);
    } else if (e.key === 'Tab') {
      setOpen(false, false);
    }
  });
  addEventListener('pointerdown', (e) => {
    if (isOpen() && e.target instanceof Node && !panel.contains(e.target) && !trigger.contains(e.target)) {
      setOpen(false, false);
    }
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) setOpen(false, true);
  });

  music.state.subscribe((s, was) => {
    if (s.id !== was.id) mark();
  });
  lang.subscribe(words);
  words();
  mark();
}
