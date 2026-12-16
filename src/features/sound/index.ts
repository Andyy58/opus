// The sound switch (docs/design.md § Music): every [data-sound] element — the header switch and the hero's call to
// action — turns sound on and off. Turning it on plays a short taste of the piece from the shared position. The
// header switch says which state it is in; the call to action steps aside once sound is on (its .on class).
//
// The choice is remembered. A browser lets no page make sound before the visitor has clicked or pressed a key, so
// a returning visitor who left sound on gets it back at their first click or key press anywhere, without a taste.
//
// Someone playing a silent page is nudged once: after a few notes the line under the hero's call to action
// ([data-hint], empty otherwise) points at the switch for a moment and the switch shakes. It puts back whatever it
// found there, unless something else has written to the line meanwhile.
import { music } from '@/audio';
import type { Key, Vars } from '@/content/i18n';
import { t } from '@/platform/i18n';
import { getPref, setPref } from '@/platform/prefs';

/** Notes played on a silent page before the nudge (the prototype's sixth touch). */
const NUDGE_AFTER = 6;
/** Notes closer together than this are one touch (a chord). */
const CHORD_MS = 40;
/** How long the hint line points at the switch, and how long the switch shakes. */
const NUDGE_MS = 3600;
const SHAKE_MS = 700;
const OFF_HINT: Key = 'sound.offHint';

/** Point a marked element at a dictionary key so the language switch keeps it right. */
function setKey(el: HTMLElement, key: Key, vars?: Vars): void {
  el.dataset['i18n'] = key;
  if (vars) el.dataset['i18nVars'] = JSON.stringify(vars);
  else delete el.dataset['i18nVars'];
  el.textContent = t(key, vars);
}

function render(buttons: readonly HTMLElement[], on: boolean): void {
  for (const button of buttons) {
    button.classList.toggle('on', on);
    if (button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', String(on));
    const label = button.querySelector<HTMLElement>('[data-sound-label]');
    // The "· turn on" part is hidden by the switch's own styles while it is on.
    if (label) setKey(label, on ? 'sound.on' : 'sound.off');
  }
}

function nudger(buttons: readonly HTMLElement[]): { cancel(): void } {
  let silent = 0;
  let last = -Infinity;
  let restore: (() => void) | null = null;

  const nudge = (): void => {
    const timers: number[] = [];
    const switches = buttons.filter((b) => b.hasAttribute('aria-pressed'));
    for (const b of switches) b.classList.add('nudge');
    timers.push(window.setTimeout(() => switches.forEach((b) => b.classList.remove('nudge')), SHAKE_MS));

    const saved = [...document.querySelectorAll<HTMLElement>('[data-hint]')].map((el) => ({
      el,
      key: el.dataset['i18n'] as Key | undefined,
      vars: el.dataset['i18nVars'],
      text: el.textContent,
    }));
    for (const { el } of saved) setKey(el, OFF_HINT);
    restore = () => {
      timers.forEach(clearTimeout);
      switches.forEach((b) => b.classList.remove('nudge'));
      restore = null;
      for (const { el, key, vars, text } of saved) {
        if (el.dataset['i18n'] !== OFF_HINT) continue; // something else has written here since
        if (!key) {
          delete el.dataset['i18n'];
          el.textContent = text;
          continue;
        }
        if (vars) el.dataset['i18nVars'] = vars;
        el.dataset['i18n'] = key;
        el.textContent = t(key, vars ? (JSON.parse(vars) as Vars) : undefined);
      }
    };
    timers.push(window.setTimeout(() => restore?.(), NUDGE_MS));
  };

  const stop = music.onNote((_pitch, _velocity, free) => {
    if (free || music.soundOn.get()) return;
    const now = performance.now();
    if (now - last < CHORD_MS) return;
    last = now;
    if (++silent === NUDGE_AFTER) {
      nudge();
      stop();
    }
  });
  return { cancel: () => restore?.() };
}

/**
 * Sound was on when the visitor left: turn it on again at the first input the browser counts as theirs. A press on
 * a sound switch is left to the switch.
 */
function restore(): void {
  // What browsers accept as the visitor's own act: a key, a mouse press, the end of a touch.
  const types = ['keydown', 'mousedown', 'pointerup', 'touchend'] as const;
  const disarm = (): void => types.forEach((type) => removeEventListener(type, act, true));
  function act(e: Event): void {
    if (e.target instanceof Element && e.target.closest('[data-sound]')) return disarm();
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    disarm();
    if (!music.soundOn.get()) music.setSound(true, 'restore');
  }
  types.forEach((type) => addEventListener(type, act, true));
}

let started = false;

/** Wire every [data-sound] element. Idempotent; call once from the page's client script. */
export function startSound(): void {
  if (started) return;
  started = true;
  const buttons = [...document.querySelectorAll<HTMLElement>('[data-sound]')];
  const header = buttons.find((b) => b.hasAttribute('aria-pressed'));
  const nudge = nudger(buttons);

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const on = !music.soundOn.get();
      // The call to action hides once sound is on; keep keyboard focus on the switch that remains.
      if (on && button !== header && document.activeElement === button) header?.focus();
      music.setSound(on, button === header ? 'header' : 'hero');
      if (on) music.taste();
    });
  }
  music.soundOn.subscribe((on) => {
    render(buttons, on);
    if (on) nudge.cancel();
    setPref('sound', on ? 'on' : 'off');
  });
  if (getPref('sound') === 'on') restore();
  render(buttons, music.soundOn.get());
}
