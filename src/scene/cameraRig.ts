import * as THREE from 'three';
import { HU, R, U, yTop } from '../config';
import { HKM } from '../physics';
import { reduceMotion, sceneScale, state } from '../state';
import type { Stage } from './stage';

const pos = new THREE.Vector3();
const target = new THREE.Vector3();

/** Eases the camera towards the active preset, following the scene as it moves in frame kv. */
export function aimCamera(stage: Stage, kv: number, dt: number): void {
  if (state.cam === 'free' || state.cam === 'seen') return;
  const s = sceneScale(kv);
  const off = kv * s * state.d * U;
  const yRider = s * (yTop(0) - Math.min(state.d, HKM) * U) + off;
  const gnd = off;
  const mid = gnd + s * HU * 0.45;

  switch (state.cam) {
    case 'wide':
      target.set(0, mid, 0);
      pos.set(66, mid + 36, 92);
      break;
    case 'side':
      target.set(0, mid, 0);
      pos.set(0, mid + 2, state.compare ? 118 : 100);
      break;
    case 'rider':
      target.set(0, gnd, -6);
      pos.set(8, yRider + 7, 22);
      break;
    case 'planet': {
      // Whole Earth, from above the shower's side, so a squashed planet reads as a disc.
      const centre = -R * s + off;
      target.set(0, centre, 0);
      pos.set(120, centre + 150, 260);
      break;
    }
    case 'ground':
      target.set(0, Math.max(yRider, gnd + 10), 0);
      pos.set(17, gnd + 1.6, 17);
      break;
  }
  const e = reduceMotion || state.still ? 1 : 1 - Math.exp(-dt * 3.2);
  stage.camera.position.lerp(pos, e);
  stage.controls.target.lerp(target, e);
}
