/** 'planet' pulls right back to show the whole Earth (used by the tour). */
export type CamMode = 'wide' | 'side' | 'rider' | 'ground' | 'planet' | 'seen' | 'free';
/** 0 Earth's frame, 1 muons' frame, 2 compare (split screen). */
export type Frame = 0 | 1 | 2;

import type { Fudge } from './suspects';

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Shared mutable app state. */
export const state = {
  /** Muon energy, GeV. */
  energy: 1,
  beta: 0,
  gamma: 1,
  /** Show the formulas behind each readout. */
  maths: false,
  rel: true,
  playing: !reduceMotion,
  /** km the muons have descended, measured in Earth's frame. */
  d: 0,
  /** Seconds spent paused at the end of a run. */
  hold: 0,
  /** Displayed frame blend: 0 Earth, 1 muons. Eases towards kT. */
  k: 0,
  kT: 0 as 0 | 1,
  cam: 'wide' as CamMode,
  compare: false,
  /** Compare divider position, 0–1. */
  split: 0.5,
  /** Animation clock in seconds (slows during frame flips). */
  clock: 0,
  /** Remaining visibility of the ÷γ hero number. */
  heroT: 0,
  sound: false,
  /** Pixels on the right of the stage covered by the tour card (0 when hidden or on narrow screens). */
  occludeRight: 0,
  /** Frozen for screenshots (?still): no grain, no easing, no pulsing. */
  still: false,
  /** An alternative to relativity being tested on the suspects board (only applies with relativity off). */
  fudge: null as null | { kind: Fudge; k: number },
  /** Spacetime diagram panel open. */
  diagram: false,
  /** Muon picked by clicking in the 3D view (null: the default tagged one). */
  pick: null as number | null,
  flying: 0,
  landed: 0,
};

/** The fudge factor in force: 1 unless relativity is off and a suspect is being tested. */
export const fudgeK = (): number => (!state.rel && state.fudge ? state.fudge.k : 1);

/**
 * How many times further a muon gets before decaying than Newton says, in Earth's distances:
 * γ with relativity on, the fudge factor with a suspect, otherwise 1.
 */
export const effGamma = (): number => (state.rel ? state.gamma : fudgeK());

/** Length scale along the motion for frame blend kv: γ^−kv with relativity; ÷k for the "shorter distances" suspect. */
export const sceneScale = (kv: number): number =>
  state.rel ? state.gamma ** -kv : state.fudge?.kind === 'distance' ? 1 / fudgeK() : 1;

/** Factor by which the trip is quicker on Earth's clocks: the speed and distance suspects shorten it. */
export const tripSpeedup = (): number => (!state.rel && state.fudge && state.fudge.kind !== 'lifetime' ? fudgeK() : 1);
