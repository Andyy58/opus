// The bottom bar (docs/design.md § Bottom bar): the keyboard, its string edge, what is playing, the programme and
// the lid. Markup is components/bar/Bar.astro; this wires it to music and the stage.
import { music } from '@/audio';
import { hiddenTune, pianoInput } from '@/platform/controls';
import { t } from '@/platform/i18n';
import { setBloom, storm } from '@/stage';
import { createEdge } from './edge';
import { createKeys } from './keys';
import { startLid } from './lid';
import { startProgramme } from './programme';
import { startStatus } from './status';
import { createToast } from './toast';

/** Where a note plucks the closed bar's string: spread by pitch along its length. */
const byPitch = (pitch: number): number => 0.04 + 0.92 * Math.max(0, Math.min(1, (pitch - 30) / 70));

/** The hidden tune: these seven keys in a row, in any key (the steps from the first note, in semitones). */
const TUNE = '0,0,7,7,9,9,7';
const TUNE_PETALS = 110;

function readDurations(raw: string | undefined): Record<string, number> {
  try {
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function startBar(bar: HTMLElement | null): void {
  if (!bar) return;
  const q = <T extends Element = HTMLElement>(sel: string): T | null => document.querySelector<T>(sel);
  const canvas = bar.querySelector<HTMLCanvasElement>('[data-bar-wire]');
  const keysEl = bar.querySelector<HTMLElement>('[data-bar-keys]');
  const lid = bar.querySelector<HTMLButtonElement>('[data-bar-lid]');
  const trigger = bar.querySelector<HTMLButtonElement>('[data-bar-piece]');
  const panel = q('[data-bar-programme]');
  const list = panel?.querySelector<HTMLElement>('[role="listbox"]');

  startStatus(
    {
      bar,
      play: bar.querySelector<HTMLButtonElement>('[data-bar-play]'),
      title: bar.querySelector('[data-bar-title]'),
      state: bar.querySelector('[data-bar-state]'),
      composer: bar.querySelector('[data-bar-by]'),
      time: bar.querySelector('[data-bar-time]'),
    },
    readDurations(bar.dataset['durations']),
  );
  const announce = createToast(q('[data-bar-toast]'));
  if (trigger && panel && list) startProgramme({ trigger, panel, list, announce });

  const played: number[] = [];
  const edge = canvas ? createEdge(bar, canvas, lid) : null;
  const keys = keysEl
    ? createKeys(keysEl, (pitch, method) => {
        if (!music.soundOn.get()) music.setSound(true, 'piano');
        music.strike(pitch);
        pianoInput.set(method);
        played.push(pitch);
        if (played.length > 7) played.shift();
        if (played.length === 7 && played.map((p) => p - (played[0] ?? 0)).join() === TUNE) {
          played.length = 0;
          hiddenTune.set(true);
          setBloom(1);
          storm(TUNE_PETALS);
          announce(t('bar.hiddenTune'));
        }
      })
    : null;
  if (edge && lid) startLid(bar, lid, edge);

  music.onNote((pitch, velocity) => {
    keys?.light(pitch);
    if (!edge) return;
    const x = bar.classList.contains('flat') ? null : keys?.position(pitch);
    edge.pluck(x ?? byPitch(pitch), velocity);
  });
}
