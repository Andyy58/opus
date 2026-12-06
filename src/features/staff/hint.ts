// The hint line under the staff: how to play it on this device (rest the cursor, or tap) and what it will play —
// the current piece's long title. Driven by data-i18n + data-i18n-vars so a language switch re-renders it, and so
// another feature may swap in a key of its own for a while and put back whichever key was there.
import { music } from '@/audio';
import { pieceById } from '@/content/pieces';
import type { Key } from '@/content/i18n';
import { lang, t } from '@/platform/i18n';

export function startHint(el: HTMLElement): void {
  const hover = matchMedia('(hover: hover)');

  const render = (): void => {
    const piece = pieceById(music.state.get().id);
    const vars = { piece: piece ? piece.longTitle[lang.get()] : '' };
    el.dataset['i18nVars'] = JSON.stringify(vars);
    const key = el.dataset['i18n'];
    // Only the hint's own keys are replaced; a key someone else put here stays until they restore ours.
    if (!key || key.startsWith('hint.')) el.dataset['i18n'] = hover.matches ? 'hint.hover' : 'hint.tap';
    el.textContent = t(el.dataset['i18n'] as Key, vars);
  };

  let id = music.state.get().id;
  music.state.subscribe((s) => {
    if (s.id === id) return;
    id = s.id;
    render();
  });
  lang.subscribe(render);
  hover.addEventListener('change', render);
  render();
}
