// The real section links stay the staff's accessible navigation. While the staff is drawn, each link is laid exactly
// over its drawn label, its own text transparent so the canvas shows through: keyboard users reach the four links in
// order, focus lights the notehead and the link's focus ring, and Enter goes there and plays a beat. Pointers go to
// the canvas underneath, which handles hover and clicks itself.
import type { StaffLayout } from '@/core/staff';

export interface StaffNav {
  /** Move the links to their labels for this layout. */
  place(layout: StaffLayout): void;
}

export function startNav(
  nav: HTMLElement,
  on: { focus(i: number): void; blur(i: number): void; activate(): void },
): StaffNav {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a')];
  nav.classList.add('live');
  links.forEach((a, i) => {
    a.addEventListener('focus', () => on.focus(i));
    a.addEventListener('blur', () => on.blur(i));
    a.addEventListener('click', () => on.activate());
  });
  return {
    place(l) {
      links.forEach((a, i) => {
        a.style.setProperty('--x', `${(l.noteX[i] ?? 0).toFixed(1)}px`);
        a.style.setProperty('--y', `${l.labelY.toFixed(1)}px`);
        a.style.setProperty('--size', `${l.labelSize.toFixed(1)}px`);
      });
    },
  };
}
