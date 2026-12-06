// The look-ahead timer: while a piece is playing, wake every PERIOD ms and schedule the notes due within the next
// window on the audio clock. This is the one permitted setInterval in the codebase (ARCHITECTURE.md § Music); a
// single timeout covers the one other wait, a queued touch falling due.

const PERIOD = 50;

export interface Scheduler {
  /** Keep the interval running (true) or let it sleep (false). Idempotent. */
  run(active: boolean): void;
  /** Call the task once at `delay` ms from now (replacing an earlier wake), or cancel it with null. */
  wake(delay: number | null): void;
}

export function createScheduler(task: () => void): Scheduler {
  let interval: ReturnType<typeof setInterval> | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  return {
    run(active) {
      if (active && interval === undefined) interval = setInterval(task, PERIOD);
      else if (!active && interval !== undefined) {
        clearInterval(interval);
        interval = undefined;
      }
    },
    wake(delay) {
      clearTimeout(timeout);
      timeout = delay === null ? undefined : setTimeout(task, Math.max(0, delay));
    },
  };
}
