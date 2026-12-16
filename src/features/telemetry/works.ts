import { works, type WorkId } from '@/content/works';
import { track } from '@/platform/telemetry';
import { watchDwell } from './dwell';

export function workId(el: Element): WorkId | undefined {
  const id = el.closest<HTMLElement>('[data-work]')?.dataset['work'];
  return works.find((work) => work.id === id)?.id;
}

export function watchWorks(): void {
  const root = document.querySelector('[data-works]');
  if (!root) return;
  const opened = new Set<WorkId>();
  const viewed = new Set<WorkId>();

  // Only one row can be open. Include the default row even if nobody touches its toggle.
  const follow = watchDwell(0.5, () => {
    const text = root.querySelector('[data-work][data-open] [data-more] p');
    if (!text) return null;
    const id = workId(text);
    if (!id || viewed.has(id)) return null;
    return {
      text,
      viewed() {
        viewed.add(id);
        track('work-view', { id });
      },
    };
  });

  new MutationObserver((records) => {
    for (const record of records) {
      const el = record.target as HTMLElement;
      if (el.getAttribute('aria-expanded') !== 'true' || record.oldValue === 'true') continue;
      const id = workId(el);
      if (!id || opened.has(id)) continue;
      opened.add(id);
      track('work', { id });
    }
    follow();
  }).observe(root, { subtree: true, attributes: true, attributeFilter: ['aria-expanded'], attributeOldValue: true });
}
