// The roll moves on its own during a selection and "Play through". Its input mode distinguishes
// those moves from scrolling. Only the selected role's bullets count towards a view: the cards
// lie one over another, so even the hidden cards can intersect the viewport.
import type { RoleId } from '@/content/experience';
import { activeRole, rollMode, type RollInput } from '@/platform/roll';
import { track } from '@/platform/telemetry';
import { watchDwell } from './dwell';

const VISIBLE_SHARE = 0.2;
const DEPTH = ['1', '2', '3', '4', '5'] as const;

export function watchExperience(): void {
  const section = document.querySelector('[data-movement="experience"]');
  if (!section) return;
  const used = new Set<RollInput>();
  const viewed = new Set<RoleId>();

  const follow = watchDwell(VISIBLE_SHARE, () => {
    const id = activeRole.get();
    if (!id || viewed.has(id) || rollMode.get() === 'play') return null;
    const text = section.querySelector(`[data-role="${id}"] ul`);
    if (!text) return null;
    return {
      text,
      viewed() {
        const via = rollMode.get();
        if (via === 'play') return;
        const depth = DEPTH[viewed.size] ?? '6+';
        viewed.add(id);
        track('experience-view', { id, depth, via });
      },
    };
  });

  rollMode.subscribe((mode, previous) => {
    if (mode !== 'initial' && mode !== 'after-play' && !used.has(mode)) {
      used.add(mode);
      track('experience-use', { method: mode });
    }
    if (mode === 'play' || previous === 'play') follow();
  });
  activeRole.subscribe(follow);
}
