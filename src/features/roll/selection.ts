// Which role is showing: its chip is pressed, its note and key are lit, its panel is the one visible below the roll
// (with, at either side, the chip of the role before and of the role after), and the string along the panel's top edge
// is plucked when it changes. Also turns the chips (links to the roles
// when there are no scripts) into real buttons, and makes the panels a polite live region.
import { Str } from '@/core/strings';
import type { Role } from '@/content/experience';
import { addString, type StringHandle } from '@/stage';

export class Selection {
  /** Index of the role showing; -1 before the first. */
  current = -1;
  private readonly chips: HTMLButtonElement[];
  private readonly panels: (HTMLElement | null)[];
  private readonly notes: (HTMLElement | null)[];
  private readonly keys: HTMLElement[];
  private readonly string: StringHandle | null = null;
  /** The arrows at either side of the role showing. */
  private readonly back: HTMLButtonElement | null;
  private readonly fwd: HTMLButtonElement | null;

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
    this.panels = roles.map((r) => find(`[data-role="${r.id}"]`));
    this.notes = roles.map((r) => find(`[data-note="${r.id}"]`));
    this.keys = [...section.querySelectorAll<HTMLElement>('[data-roll-gut] > b')];
    this.back = section.querySelector<HTMLButtonElement>('[data-role-prev]');
    this.fwd = section.querySelector<HTMLButtonElement>('[data-role-next]');
    const detail = find('[data-roll-detail]');
    detail?.setAttribute('aria-live', 'polite');
    const canvas = section.querySelector<HTMLCanvasElement>('[data-roll-string]');
    if (canvas) this.string = addString({ canvas, str: new Str(140, 0.988) });
    // Panels are revealed with the roll; their own entrance is the selection's.
    for (const panel of this.panels) panel?.classList.add('in');
  }

  /** Run `choose(i)` when the chip for role i is pressed, or an arrow beside the role showing asks for its neighbour. */
  onChoose(choose: (i: number) => void): void {
    this.chips.forEach((chip, i) => chip.addEventListener('click', () => choose(i)));
    this.back?.addEventListener('click', () => choose(this.current - 1));
    this.fwd?.addEventListener('click', () => choose(this.current + 1));
  }

  /** Show role `i`; `pluck` the string if it changed. */
  show(i: number, pluck: boolean): void {
    if (i === this.current) return;
    this.current = i;
    this.roles.forEach((_, k) => {
      const on = k === i;
      this.chips[k]?.setAttribute('aria-pressed', String(on));
      this.notes[k]?.classList.toggle('cur', on);
      if (on) this.notes[k]?.setAttribute('aria-current', 'true');
      else this.notes[k]?.removeAttribute('aria-current');
      this.panels[k]?.classList.toggle('on', on);
    });
    this.point(this.back, this.roles[i - 1]);
    this.point(this.fwd, this.roles[i + 1]);
    const row = this.roles[i]?.roll.row;
    this.keys.forEach((key, r) => key.classList.toggle('on', r === row));
    if (pluck) this.string?.pluck(0.1 + Math.random() * 0.8, 1.3, 8);
  }

  /** An arrow shows the chip of the role it leads to, or goes when there is none. */
  private point(button: HTMLButtonElement | null, to: Role | undefined): void {
    if (!button) return;
    button.disabled = !to;
    for (const chip of button.querySelectorAll<HTMLElement>('[data-to]')) {
      chip.classList.toggle('on', chip.dataset['to'] === to?.id);
    }
  }
}
