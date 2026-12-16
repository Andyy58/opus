// A view needs one continuous pause on the current text. Start over on a new selection,
// a hidden tab or a scroll out of view. Never add several quick passes together.
const DWELL_MS = 2000;

interface Reading {
  text: Element;
  viewed(): void;
}

/** Follow the current passage. Call the returned function when the selection changes. */
export function watchDwell(threshold: number, selected: () => Reading | null): () => void {
  let timer: number | undefined;
  let observer: IntersectionObserver | undefined;

  function follow(): void {
    clearTimeout(timer);
    observer?.disconnect();
    observer = undefined;
    if (document.hidden) return;
    const reading = selected();
    if (!reading) return;
    observer = new IntersectionObserver(
      (entries, current) => {
        if (observer !== current) return;
        clearTimeout(timer);
        if ((entries.at(-1)?.intersectionRatio ?? 0) < threshold) return;
        timer = window.setTimeout(() => {
          if (document.hidden || observer !== current) return;
          current.disconnect();
          observer = undefined;
          reading.viewed();
        }, DWELL_MS);
      },
      // Exclude the fixed header and piano. Ancestor clipping also applies during expansion.
      { rootMargin: '-80px 0px', threshold },
    );
    observer.observe(reading.text);
  }

  document.addEventListener('visibilitychange', follow);
  follow();
  return follow;
}
