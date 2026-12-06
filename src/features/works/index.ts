// The works catalogue (docs/design.md § Sections, "Works"): each row's head button opens and closes its description
// (one row is open at a time, the first to begin with), a mouse crossing a row plays a soft step, and resting on the
// catalogue plays the piece in real time until the cursor leaves, as resting on the staff does, the rule under each row is a string that hovering across or opening plucks, opening or
// clicking a row plays the next step of the piece at an even loudness, and hovering or focusing a row makes its
// incipit sing. The markup and styles are components/sections/Works.astro.
import { music } from '@/audio';
import { Str } from '@/core/strings';
import { token } from '@/platform/theme';
import { addString, bloom, css, mix, reducedMotion, rgbOf, type StringHandle } from '@/stage';
import { hush, sing } from './sing';

/** The prototype's numbers: rules settle quickly, and a pluck is a firm, broad bump. */
const POINTS = 120;
const DAMP = 0.986;
const PLUCK = 1.1;
const PLUCK_WIDTH = 7;
/** Clicks play an even, moderate step (docs/design.md § Music); a mouse crossing a row, a slightly softer one. */
const VELOCITY = 0.6;
const HOVER_VELOCITY = 0.55;
/** A cursor that stays on the catalogue this long is resting there, and the piece plays, ms. */
const REST_MS = 260;

/** The live highlight, as `--hi` mixes it in CSS: ink in monochrome, moving to the rose as the page blooms. */
function highlight(): string {
  const b = bloom.get();
  const live = mix(rgbOf('--mute'), rgbOf('--bloom-accent'), Math.min(1, b * 1.3));
  return css(mix(rgbOf('--ink'), live, b));
}

interface Row {
  el: HTMLElement;
  button: HTMLButtonElement;
  more: HTMLElement | null;
  rule: StringHandle | null;
  hovered: boolean;
}

function pluck(row: Row, x?: number): void {
  if (!row.rule || reducedMotion.get()) return;
  let pos = 0.5;
  if (x !== undefined) {
    const r = row.el.getBoundingClientRect();
    if (r.width > 0) pos = Math.max(0, Math.min(1, (x - r.left) / r.width));
  }
  row.rule.pluck(pos, PLUCK, PLUCK_WIDTH);
}

function setOpen(row: Row, open: boolean): void {
  row.button.setAttribute('aria-expanded', String(open));
  row.el.toggleAttribute('data-open', open);
  // Out of the tab order and the accessibility tree at once, not only when the closing animation ends.
  row.more?.toggleAttribute('inert', !open);
  row.rule?.wake();
}

function wire(row: Row, rows: readonly Row[]): void {
  const { el, button } = row;
  button.addEventListener('click', (e) => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    for (const other of rows) if (other !== row && other.el.hasAttribute('data-open')) setOpen(other, false);
    setOpen(row, open);
    // A keyboard press has no pointer position (detail 0): pluck the middle.
    if (open) pluck(row, e.detail > 0 ? e.clientX : undefined);
    music.next({ velocity: VELOCITY });
  });
  el.addEventListener('pointerenter', (e) => {
    pluck(row, e.clientX);
    if (e.pointerType === 'touch') return;
    // Answered now or not at all: crossing several rows quickly must not leave notes sounding afterwards.
    music.next({ velocity: HOVER_VELOCITY, wait: false });
    row.hovered = true;
    sing(el);
  });
  el.addEventListener('pointerleave', () => {
    row.hovered = false;
    if (!button.matches(':focus-visible')) hush(el);
  });
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) sing(el);
  });
  button.addEventListener('blur', () => {
    if (!row.hovered) hush(el);
  });
}

/** Bring the catalogue's rows to life. Idempotent per list. */
export function initWorks(root: ParentNode = document): void {
  const list = root.querySelector<HTMLElement>('[data-works]');
  if (!list || list.hasAttribute('data-live')) return;
  const rows: Row[] = [];

  for (const el of list.querySelectorAll<HTMLElement>('[data-work]')) {
    const button = el.querySelector<HTMLButtonElement>('button[aria-expanded]');
    if (!button) continue;
    const canvas = el.querySelector<HTMLCanvasElement>('canvas');
    const more = el.querySelector<HTMLElement>('[data-more]');
    const row: Row = { el, button, more, rule: null, hovered: false };
    if (canvas?.getContext('2d')) {
      row.rule = addString({
        canvas,
        str: new Str(POINTS, DAMP),
        stroke: () => (el.hasAttribute('data-open') ? highlight() : token('--ink')),
      });
    }
    setOpen(row, rows.length === 0);
    wire(row, rows);
    rows.push(row);
  }

  // Resting on the catalogue plays the piece, as resting on the staff does; leaving it stops. Moving from row to
  // row keeps it going.
  let rest = 0;
  let resting = false;
  list.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || resting) return;
    resting = true;
    rest = window.setTimeout(() => music.hover(true), REST_MS);
  });
  list.addEventListener('pointerleave', () => {
    resting = false;
    clearTimeout(rest);
    if (music.state.get().held) music.hover(false);
  });

  // An open row's rule takes the page's colour as it arrives.
  bloom.subscribe(() => {
    for (const row of rows) if (row.el.hasAttribute('data-open')) row.rule?.wake();
  });
  if (rows.some((r) => r.rule)) list.setAttribute('data-live', '');
}
