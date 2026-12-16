// What the bar says about the piece (docs/design.md § Bottom bar): play/pause for real-time playback, the piece's
// title, whether it is playing itself or waiting under your hands, the composer, and elapsed / total time. All of it
// follows music.state and the language; nothing polls — the transport publishes its position as it plays.
import { music } from '@/audio';
import { htmlLang } from '@/content/i18n';
import { pieceById } from '@/content/pieces';
import type { Localized } from '@/core/score';
import { lang, t } from '@/platform/i18n';
import { storm } from '@/stage';

/** m:ss, as a clock reads. */
export function clock(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Petals for a piece played through to its end. */
const ENCORE = 46;

const HAN = /\p{Script=Han}/u;

/** Write a piece's text in the current language, marking Chinese inside an English page (and the reverse). */
export function writeLocalized(el: HTMLElement, text: Localized): void {
  const s = text[lang.get()];
  el.textContent = s;
  const zh = HAN.test(s);
  if (zh === (lang.get() === 'zh')) el.removeAttribute('lang');
  else el.lang = htmlLang[zh ? 'zh' : 'en'];
}

export interface StatusElements {
  bar: HTMLElement;
  play: HTMLButtonElement | null;
  title: HTMLElement | null;
  state: HTMLElement | null;
  composer: HTMLElement | null;
  time: HTMLElement | null;
}

export function startStatus(els: StatusElements, durations: Readonly<Record<string, number>>): void {
  const { bar, play, title, state, composer, time } = els;

  const render = (): void => {
    const s = music.state.get();
    const piece = pieceById(s.id);
    if (!piece) return;
    if (title) writeLocalized(title, piece.title);
    if (composer) writeLocalized(composer, piece.composer);
    if (state) {
      const key = s.playing ? 'bar.nowPlaying' : 'bar.underHands';
      state.dataset['i18n'] = key;
      state.textContent = t(key);
    }
    if (time) time.textContent = `${clock(s.time)} / ${clock(s.duration || (durations[s.id] ?? 0))}`;
    if (play) {
      play.setAttribute(
        'aria-label',
        t(s.playing ? 'bar.pausePiece' : 'bar.playPiece', { piece: piece.longTitle[lang.get()] }),
      );
    }
    bar.classList.toggle('cur', s.playing); // also swaps the play and pause icons (bar.css)
  };

  play?.addEventListener('click', () => {
    if (music.state.get().playing) return music.stop();
    if (!music.soundOn.get()) music.setSound(true, 'play');
    // A piece played to its end is answered with a shower of petals.
    music.play('bar', (ended) => {
      if (ended) storm(ENCORE);
    });
  });

  music.state.subscribe(render);
  lang.subscribe(render);
  render();
}
