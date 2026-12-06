// Product telemetry behind one interface. Code reports typed events; a sink decides where they go. The default
// sink does nothing; a provider is one small sink file passed to setSink (ARCHITECTURE.md § Telemetry).
import type { Locale } from '@/content/i18n';

/** Every event the site can report, with its properties. Add an event here before tracking it. */
export interface TelemetryEvents {
  lang_switch: { from: Locale; to: Locale };
  theme_change: { to: 'light' | 'dark' | 'system' };
  sound_toggle: { on: boolean };
}
export type TelemetryEvent = keyof TelemetryEvents;

export interface TelemetrySink {
  track<E extends TelemetryEvent>(event: E, props: TelemetryEvents[E]): void;
  error(error: unknown, context?: Record<string, string>): void;
}

const noop: TelemetrySink = { track() {}, error() {} };
let sink: TelemetrySink = noop;

export function setSink(next: TelemetrySink | null): void {
  sink = next ?? noop;
}

export function track<E extends TelemetryEvent>(event: E, props: TelemetryEvents[E]): void {
  try {
    sink.track(event, props);
  } catch {
    // Telemetry must never break the page.
  }
}

export function reportError(error: unknown, context?: Record<string, string>): void {
  try {
    sink.error(error, context);
  } catch {
    // As above: a failing sink is not the visitor's problem.
  }
}
