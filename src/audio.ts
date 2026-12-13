import { state } from './state';

/**
 * Procedural sound (no audio files), all through one master gain so the Sound button
 * is a single mute. Three voices: a whoosh for frame flips, a soft blip for decays
 * and a Geiger-style tick for detector hits.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function bus(): [AudioContext, GainNode] | null {
  if (!state.sound) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.8;
      // Gentle limiter so bursts of hits never clip.
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      master.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return [ctx, master!];
  } catch {
    return null; // audio is decorative
  }
}

function noise(c: AudioContext, seconds: number, decay = 0): AudioBuffer {
  const buf = c.createBuffer(1, Math.max(1, Math.ceil(c.sampleRate * seconds)), c.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (decay ? Math.exp(-i / (ch.length * decay)) : 1);
  return buf;
}

/** Filtered-noise sweep for a frame flip: rising into the muons' frame, falling back. */
export function whoosh(up: boolean): void {
  const b = bus();
  if (!b) return;
  const [c, out] = b;
  const t = c.currentTime;
  const len = 1.3;
  const src = c.createBufferSource();
  src.buffer = noise(c, len);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(up ? 260 : 2600, t);
  f.frequency.exponentialRampToValueAtTime(up ? 2600 : 260, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.22, t + 0.35);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + len);
}

let lastClick = 0;
/** A short Geiger-counter tick for a detector hit. */
export function click(): void {
  const now = performance.now();
  if (now - lastClick < 25) return;
  const b = bus();
  if (!b) return;
  lastClick = now;
  const [c, out] = b;
  const src = c.createBufferSource();
  src.buffer = noise(c, 0.02, 0.18);
  const f = c.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 1800;
  const g = c.createGain();
  g.gain.value = 0.35;
  src.connect(f).connect(g).connect(out);
  src.start();
}

let lastBlip = 0;
/** A soft, falling blip for a decay: quieter than a detector tick, so arrivals stand out. */
export function blip(): void {
  const now = performance.now();
  if (now - lastBlip < 45) return;
  const b = bus();
  if (!b) return;
  lastBlip = now;
  const [c, out] = b;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = 'sine';
  const f0 = 480 + Math.random() * 160;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t + 0.09);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.07, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.12);
}
