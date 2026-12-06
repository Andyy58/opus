// The look-ahead timer: while anything is playing, wake every PERIOD ms and schedule the notes due within the next
// window on the audio clock. This is the one permitted setInterval in the codebase (ARCHITECTURE.md § Music).

const PERIOD = 50;

export interface Scheduler {
  /** Keep the interval running (true) or let it sleep (false). Idempotent. */
  run(active: boolean): void;
}

export function createScheduler(task: () => void): Scheduler {
  let interval: ReturnType<typeof setInterval> | undefined;
  return {
    run(active) {
      if (active && interval === undefined) interval = setInterval(task, PERIOD);
      else if (!active && interval !== undefined) {
        clearInterval(interval);
        interval = undefined;
      }
    },
  };
}
