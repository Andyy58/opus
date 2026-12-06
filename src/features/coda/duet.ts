// The pixel-art duet behind the Coda fades in only at the very end of the page (docs/design.md § Sections): a
// sentinel at the foot of the Coda is watched, and the duet shows while it is within END_PX of the screen's bottom.
// Markup: [data-duet] (gets .on) and [data-coda-end] (the sentinel).

/** How close to the end counts as the end (the prototype's 150 px). */
const END_PX = 150;

export function initDuet(): void {
  const duet = document.querySelector<HTMLElement>('[data-duet]');
  const end = document.querySelector<HTMLElement>('[data-coda-end]');
  if (!duet || !end) return;
  new IntersectionObserver(
    ([entry]) => {
      if (entry) duet.classList.toggle('on', entry.isIntersecting);
    },
    { rootMargin: `0px 0px ${END_PX}px 0px` },
  ).observe(end);
}
