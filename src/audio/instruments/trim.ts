// A sample loader for smplr that keeps only as much of each recording as is ever heard. The piano's recordings run
// up to twelve seconds; most notes are let go long before, and a decoded second costs about 370 kB. Each recording
// is cut a little after the furthest any note reaches into it (core/piano.ts `longestUse`), with a short fade so the
// cut never clicks even if something does reach it.
import type { SampleLoader, SampleLoaderLoadOptions, SmplrPreset } from 'smplr';

type Factory = (context: BaseAudioContext) => SampleLoader;
type Progress = (loaded: number, total: number) => void;

/** Kept past the furthest a note reaches, seconds; the fade happens inside it. */
const MARGIN = 0.05;
const FADE = 0.02;

/** `buffer` cut to `seconds`, fading out over its last moment; the same buffer if it is no longer than that. */
function shorten(ctx: BaseAudioContext, buffer: AudioBuffer, seconds: number): AudioBuffer {
  const length = Math.ceil(seconds * buffer.sampleRate);
  if (length >= buffer.length) return buffer;
  const out = ctx.createBuffer(buffer.numberOfChannels, length, buffer.sampleRate);
  const fade = Math.min(length, Math.ceil(FADE * buffer.sampleRate));
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c).slice(0, length);
    for (let k = 0; k < fade; k++) data[length - 1 - k] = (data[length - 1 - k] ?? 0) * (k / fade);
    out.copyToChannel(data, c);
  }
  return out;
}

/**
 * A loader that trims every recording to `seconds(name)` (left whole where that is undefined) and keeps the trimmed
 * buffers, so instruments sharing it share them. smplr's own loader caches what it decodes at full length; one is
 * made for each load and dropped with the full-length buffers once they are trimmed.
 */
export function trimmingLoader(
  make: Factory,
  ctx: BaseAudioContext,
  seconds: (name: string) => number | undefined,
): SampleLoader {
  const kept = new Map<string, AudioBuffer>();
  async function load(
    json: SmplrPreset,
    options?: SampleLoaderLoadOptions | Progress,
  ): Promise<Map<string, AudioBuffer>> {
    const given = typeof options === 'function' ? { onProgress: options } : (options ?? {});
    const buffers = new Map([...kept, ...(given.buffers ?? [])]);
    const got = await make(ctx).load(json, given.onProgress ? { buffers, onProgress: given.onProgress } : { buffers });
    const out = new Map<string, AudioBuffer>();
    for (const [name, buffer] of got) {
      let trimmed = kept.get(name);
      if (!trimmed) {
        const s = seconds(name);
        trimmed = s === undefined ? buffer : shorten(ctx, buffer, s + MARGIN);
        kept.set(name, trimmed);
      }
      out.set(name, trimmed);
    }
    return out;
  }
  return { load } as SampleLoader;
}
