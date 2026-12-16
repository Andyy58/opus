// Which role is showing: its chip is pressed, its note and key are lit, and its panel is the one visible below the
// roll. Also turns the chips (links to the roles when there are no scripts) into real buttons, wires the
// previous/next buttons at the end of each role (experience/RoleStep.astro), and makes the panels a polite live
// region.
import type { Role } from '@/content/experience';
import { activeRole } from '@/platform/roll';
import { Fit } from './fit';

export class Selection {
  /** Index of the role showing; -1 before the first. */
  current = -1;
  private readonly chips: HTMLButtonElement[];
  private readonly badges: (HTMLButtonElement | null)[];
  private readonly behind = new Set<number>();
  private folded = 0;
  private readonly panels: (HTMLElement | null)[];
  private readonly notes: (HTMLElement | null)[];
  private readonly keys: HTMLElement[];
  private readonly fit: Fit | null;
  /** The previous/next buttons at the end of the roles, each with the index of the role it goes to. */
  private readonly steps: { button: HTMLButtonElement; to: number }[];

  constructor(
    section: HTMLElement,
    private readonly roles: readonly Role[],
  ) {
    const find = (sel: string): HTMLElement | null => section.querySelector<HTMLElement>(sel);
    this.chips = roles.map((r) => {
      const link = find(`[data-chip="${r.id}"]`);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset['chip'] = r.id;
      button.setAttribute('aria-pressed', 'false');
      if (link) {
        button.append(...link.childNodes);
        link.replaceWith(button);
      }
      return button;
    });
    this.badges = roles.map((r) => section.querySelector<HTMLButtonElement>(`[data-roll-badge="${r.id}"]`));
    this.panels = roles.map((r) => find(`[data-role="${r.id}"]`));
    this.notes = roles.map((r) => find(`[data-note="${r.id}"]`));
    this.keys = [...section.querySelectorAll<HTMLElement>('[data-roll-gut] b')];
    const detail = find('[data-roll-detail]');
    detail?.setAttribute('aria-live', 'polite');
    const box = find('[data-roll-box]');
    this.fit = box && new Fit(box, section);
    this.steps = [...section.querySelectorAll<HTMLButtonElement>('[data-role-go]')].map((button) => ({
      button,
      to: roles.findIndex((r) => r.id === button.dataset['roleGo']),
    }));
    // Panels are revealed with the roll; their own entrance is the selection's.
    for (const panel of this.panels) panel?.classList.add('in');
  }

  /** Run `choose(i)` when the chip for role i, or a previous/next button that goes to it, is pressed. */
  onChoose(choose: (i: number, source?: 'badge') => void, dragged: () => boolean): void {
    this.badges.forEach((badge, i) =>
      badge?.addEventListener('click', (event) => {
        if (!event.detail || !dragged()) choose(i, 'badge');
      }),
    );
    this.chips.forEach((chip, i) => chip.addEventListener('click', () => choose(i)));
    for (const { button, to } of this.steps) {
      button.addEventListener('click', () => {
        const focused = document.activeElement === button;
        choose(to);
        // The button pressed goes out of sight with its role: a keyboard carries on from the same one in the new
        // role, or from its other one where the roles end.
        if (!focused) return;
        const there = this.steps.filter((s) => s.button.closest('[data-role]') === this.panels[to]);
        const same = there.find((s) => s.button.dataset['way'] === button.dataset['way']);
        (same ?? there[0])?.button.focus({ preventScroll: true });
      });
    }
  }

  /** A role earns a pointer only once its trailing edge has passed behind the keys. */
  markEarlier(i: number, earlier: boolean): void {
    if (this.behind.has(i) === earlier) return;
    if (earlier) this.behind.add(i);
    else this.behind.delete(i);
    this.placeBadge(i);
  }

  /** Rows meeting the top row can no longer carry separate pointers. */
  fold(count: number): void {
    if (this.folded === count) return;
    this.folded = count;
    for (const i of this.behind) this.placeBadge(i);
  }

  private placeBadge(i: number): void {
    const badge = this.badges[i];
    const role = this.roles[i];
    if (!badge || !role) return;
    const earlier = this.behind.has(i);
    const folded = role.roll.row < this.folded;
    if ((!earlier || folded) && badge === document.activeElement) this.chips[i]?.focus({ preventScroll: true });
    badge.hidden = !earlier || folded;
    this.chips[i]?.classList.toggle('earlier', earlier && folded);
  }

  /** Show role `i`. */
  show(i: number): void {
    if (i === this.current) return;
    const first = this.current < 0;
    this.current = i;
    const panel = this.panels[i];
    // The first one shown has its room already.
    if (first || !panel || !this.fit) this.swap(i);
    else this.fit.change(panel, () => this.swap(i));
  }

  private swap(i: number): void {
    this.roles.forEach((_, k) => {
      const on = k === i;
      this.chips[k]?.setAttribute('aria-pressed', String(on));
      this.notes[k]?.classList.toggle('cur', on);
      if (on) this.notes[k]?.setAttribute('aria-current', 'true');
      else this.notes[k]?.removeAttribute('aria-current');
      this.panels[k]?.classList.toggle('on', on);
    });
    activeRole.set(this.roles[i]?.id ?? null);
    const row = this.roles[i]?.roll.row;
    this.keys.forEach((key, r) => key.classList.toggle('on', r === row));
  }
}
