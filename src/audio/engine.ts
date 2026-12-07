// The audio engine: the one AudioContext, created and resumed on the first user gesture (with the iOS unlock), and
// the master chain every instrument plays into — bus → master gain → compressor → speakers, with a send into a small
// hall made from a generated impulse response so nothing is heard bone-dry (ARCHITECTURE.md § Music).

export interface Engine {
  context: AudioContext;
  /** Where instruments connect. */
  input: AudioNode;
}

const MASTER_GAIN = 0.5;
const REVERB_SEND = 0.3;
const REVERB_SECONDS = 2.8;

let engine: Engine | null = null;

type ContextConstructor = typeof AudioContext;

function contextClass(): ContextConstructor | undefined {
  const w = globalThis as unknown as { AudioContext?: ContextConstructor; webkitAudioContext?: ContextConstructor };
  return w.AudioContext ?? w.webkitAudioContext;
}

/** A decaying burst of filtered noise: a hall about three seconds long. */
function impulse(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const length = Math.floor(sr * REVERB_SECONDS);
  const ir = ctx.createBuffer(2, length, sr);
  const fadeIn = sr * 0.012;
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let y = 0;
    for (let i = 0; i < length; i++) {
      const k = i / length;
      y += (Math.random() * 2 - 1 - y) * (0.55 - 0.4 * k);
      d[i] = y * Math.pow(1 - k, 2.4) * Math.min(1, i / fadeIn);
    }
  }
  return ir;
}

function build(ctx: AudioContext): Engine {
  const master = ctx.createGain();
  master.gain.value = MASTER_GAIN;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 3;
  master.connect(comp);
  comp.connect(ctx.destination);

  const verb = ctx.createConvolver();
  verb.buffer = impulse(ctx);
  const send = ctx.createGain();
  send.gain.value = REVERB_SEND;
  master.connect(send);
  send.connect(verb);
  verb.connect(comp);

  const bus = ctx.createGain();
  bus.connect(master);
  return { context: ctx, input: bus };
}

/** iOS starts a context silent until something plays inside a gesture: play one silent frame. */
function unlockIOS(ctx: AudioContext): void {
  const source = ctx.createBufferSource();
  source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  source.connect(ctx.destination);
  source.start(0);
  source.onended = () => source.disconnect();
}

/**
 * An iPhone treats Web Audio as an ambient sound, which its ring/silent switch mutes: the page looks as if it is
 * playing and nothing is heard. Asking for the "playback" audio session makes it behave like a music player, heard
 * whatever the switch says (Audio Session API, Safari 16.4 and later; a no-op everywhere else).
 */
function asPlayback(): void {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (!session) return;
  try {
    session.type = 'playback';
  } catch {
    // A browser that knows the API but not the type: leave it as it was.
  }
}

/**
 * Create the context (first call) and make sure it is running. Call it from a user gesture: browsers only let a
 * context start inside one. Returns null where Web Audio is unavailable.
 */
export function unlock(): Engine | null {
  if (!engine) {
    const Ctx = contextClass();
    if (!Ctx) return null;
    asPlayback();
    const ctx = new Ctx({ latencyHint: 'interactive' });
    engine = build(ctx);
    unlockIOS(ctx);
  }
  // 'suspended' before the first gesture or after autoplay rules; 'interrupted' on iOS after a call or a lock.
  if (engine.context.state !== 'running') void engine.context.resume().catch(() => undefined);
  return engine;
}

/** The engine if it exists; never creates one. */
export function current(): Engine | null {
  return engine;
}
