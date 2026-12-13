import * as THREE from 'three';
import { HKM } from './physics';

/** Earth radius in scene units. */
export const R = 60;
/** Atmosphere thickness in scene units (drawn hundreds of times too thick, on purpose). */
export const HU = 40;
/** Scene units per km of altitude. */
export const U = HU / HKM;
/** Number of muons per run. */
export const N = 150;
/** Seconds of screen time for the full 15 km descent. */
export const DUR = 9;
/** Radius of the muon shower footprint, scene units. */
export const SPREAD = 12;
/** Descent distance (km) at which a run ends. */
export const DEND = HKM + 0.6;
/** km of descent over which a decay fades out. */
export const FADE = 1.8;

/** Height of the top of the atmosphere at horizontal distance r from the axis. */
export const yTop = (r: number): number => Math.sqrt((R + HU) ** 2 - r * r) - R;
/** Height of the ground at horizontal distance r from the axis. */
export const yGnd = (r: number): number => Math.sqrt(R * R - r * r) - R;

/** Sunlight direction: well up over the landing site, with the day/night terminator crossing the usual views. */
export const SUN = new THREE.Vector3(-0.75, 0.6, -0.1).normalize();
