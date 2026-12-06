// The incipit "sings" while its row is hovered or focused: [data-sing] on the row starts the CSS keyframes
// (components/works/Incipit.astro). When the row is left, each note finishes the cycle it is in (the keyframes end
// at rest) before the attribute goes, so nothing snaps back mid-lift (docs/design.md § Motion).

const runs = new WeakMap<HTMLElement, number>();

function notes(row: HTMLElement): Animation[] {
  return row.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation && a.animationName === 'sing');
}

/** Start (or keep) the row singing. */
export function sing(row: HTMLElement): void {
  runs.set(row, (runs.get(row) ?? 0) + 1);
  if (row.hasAttribute('data-sing')) {
    for (const a of notes(row)) a.effect?.updateTiming({ iterations: Infinity });
    return;
  }
  row.setAttribute('data-sing', '');
}

/** Let the row stop singing at the end of each note's current cycle. */
export function hush(row: HTMLElement): void {
  if (!row.hasAttribute('data-sing')) return;
  const run = (runs.get(row) ?? 0) + 1;
  runs.set(row, run);
  const anims = notes(row);
  for (const a of anims) {
    const done = a.effect?.getComputedTiming().currentIteration ?? 0;
    a.effect?.updateTiming({ iterations: (done ?? 0) + 1 });
  }
  void Promise.all(anims.map((a) => a.finished))
    .catch(() => undefined)
    .then(() => {
      if (runs.get(row) === run) row.removeAttribute('data-sing');
    });
}
