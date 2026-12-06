// The site's single animation loop: the only requestAnimationFrame (eslint enforces it). Layers and features
// register a callback and optionally the element they draw into; the loop skips callbacks whose element is off
// screen and stops entirely when the tab is hidden or nothing visible is registered (ARCHITECTURE.md § Frame loop).

/** `dt` is seconds since the previous frame, clamped so a stall or a returning tab never causes a jump. */
export type FrameCallback = (dt: number, now: number) => void;

interface Entry {
  callback: FrameCallback;
  element: Element | null;
  visible: boolean;
}

const MAX_DT = 1 / 20;

const entries = new Set<Entry>();
const byElement = new Map<Element, Set<Entry>>();
/** Whether each element was on screen when last heard of, so a layer that wakes again draws in the same frame. */
const seen = new WeakMap<Element, boolean>();
let observer: IntersectionObserver | null = null;
let handle = 0;
let last = 0;
let listening = false;

function observe(entry: Entry & { element: Element }): void {
  observer ??= new IntersectionObserver((records) => {
    for (const record of records) {
      seen.set(record.target, record.isIntersecting);
      for (const e of byElement.get(record.target) ?? []) e.visible = record.isIntersecting;
    }
    schedule();
  });
  let group = byElement.get(entry.element);
  if (!group) {
    group = new Set();
    byElement.set(entry.element, group);
    observer.observe(entry.element);
  }
  group.add(entry);
}

function unobserve(entry: Entry): void {
  if (!entry.element) return;
  const group = byElement.get(entry.element);
  group?.delete(entry);
  if (group && group.size === 0) {
    byElement.delete(entry.element);
    observer?.unobserve(entry.element);
  }
}

function shouldRun(): boolean {
  if (document.hidden) return false;
  for (const entry of entries) if (entry.visible) return true;
  return false;
}

function tick(now: number): void {
  handle = 0;
  const dt = last ? Math.min(Math.max((now - last) / 1000, 0), MAX_DT) : 0;
  last = now;
  // Copy so callbacks may unregister themselves mid-frame.
  for (const entry of [...entries]) {
    if (!entry.visible) continue;
    try {
      entry.callback(dt, now);
    } catch (error) {
      // One broken layer must not stop every other animation; drop it and carry on.
      entries.delete(entry);
      unobserve(entry);
      console.error(error);
    }
  }
  schedule();
}

/** Start or stop the loop to match the current state. Idempotent. */
function schedule(): void {
  if (shouldRun()) {
    if (!handle) handle = requestAnimationFrame(tick);
  } else {
    if (handle) cancelAnimationFrame(handle);
    handle = 0;
    // Forget the timestamp so the first frame after waking reports dt = 0 instead of the time asleep.
    last = 0;
  }
}

function listen(): void {
  if (listening) return;
  listening = true;
  document.addEventListener('visibilitychange', schedule);
}

/**
 * Run `callback` every frame while `element` (if given) is on screen. Returns a function that unregisters it;
 * unregister when there is nothing left to animate so the loop can sleep.
 */
export function onFrame(callback: FrameCallback, element?: Element | null): () => void {
  listen();
  // An element seen on screen before is taken to be there still; the observer corrects it within a frame if not.
  const entry: Entry = { callback, element: element ?? null, visible: element ? (seen.get(element) ?? false) : true };
  entries.add(entry);
  if (entry.element) observe(entry as Entry & { element: Element });
  schedule();
  return () => {
    if (!entries.delete(entry)) return;
    unobserve(entry);
    schedule();
  };
}
