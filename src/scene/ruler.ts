import * as THREE from 'three';
import { U, yGnd, yTop } from '../config';
import { HKM } from '../physics';
import { fmtKm } from '../ui/format';
import { textSprite } from './textures';

/** The 15 km altitude ruler. */
const RX = -21;
const RY0 = yGnd(-RX);
const RY1 = yTop(-RX);
/** The reach column: how far a muon gets per lifetime, one tick per lifetime. */
const QX = -24.6;
const QY0 = yGnd(-QX);
const QY1 = yTop(-QX);
const MAX_TICKS = 60;

export interface Rulers {
  /** Distance per muon lifetime, in the Earth's rest-frame km (γβcτ, or βcτ without relativity). */
  setReach(reachKm: number): void;
  /** Re-label and re-position for length scale s and Earth offset off. */
  update(s: number, off: number): void;
}

/**
 * Both rulers live in the Earth group, so they contract with it. Measured in lifetimes,
 * the atmosphere is the same depth in both frames: that is the whole argument in one picture.
 */
export function createRulers(scene: THREE.Scene, earthGroup: THREE.Group): Rulers {
  const pts = [
    [RX, RY0],
    [RX, RY1],
    [RX - 1.6, RY0],
    [RX + 1.6, RY0],
    [RX - 1.6, RY1],
    [RX + 1.6, RY1],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  earthGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffcf9a })));

  const depthLabel = textSprite('#ffcf9a', 320, 80, '600 40px "Space Grotesk",sans-serif');
  depthLabel.sprite.scale.set(13, 3.25, 1);
  scene.add(depthLabel.sprite);

  // Reach column: a faint spine plus bright ticks, rebuilt when the energy changes.
  const spineGeo = new THREE.BufferGeometry();
  const spine = new THREE.LineSegments(spineGeo, new THREE.LineBasicMaterial({ color: 0x5ff2ff, transparent: true, opacity: 0.35 }));
  const tickGeo = new THREE.BufferGeometry();
  const ticks = new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: 0x9ff8ff }));
  earthGroup.add(spine, ticks);

  const reachLabel = textSprite('#9ff8ff', 640, 80, '600 36px "Space Grotesk",sans-serif');
  reachLabel.sprite.scale.set(22, 2.75, 1);
  scene.add(reachLabel.sprite);

  let reach = 1;
  /** Local y of the first tick, or of the ground if one lifetime overshoots it. */
  let labelY = QY1;
  let overshoot = false;

  return {
    setReach(reachKm) {
      reach = reachKm;
      const step = reachKm * U;
      const n = Math.min(MAX_TICKS, Math.floor((QY1 - QY0) / step));
      overshoot = n === 0;
      const t: THREE.Vector3[] = [];
      for (let i = 1; i <= n; i++) {
        const y = QY1 - i * step;
        t.push(new THREE.Vector3(QX - 1.1, y, 0), new THREE.Vector3(QX + 1.1, y, 0));
      }
      // Arrowhead at the ground when a single lifetime reaches past it.
      if (overshoot) t.push(new THREE.Vector3(QX - 1, QY0 + 1.4, 0), new THREE.Vector3(QX, QY0, 0), new THREE.Vector3(QX + 1, QY0 + 1.4, 0), new THREE.Vector3(QX, QY0, 0));
      tickGeo.setFromPoints(t);
      spineGeo.setFromPoints([new THREE.Vector3(QX, QY1, 0), new THREE.Vector3(QX, QY0, 0)]);
      labelY = overshoot ? (QY0 + QY1) / 2 : QY1 - step;
    },
    update(s, off) {
      depthLabel.set(fmtKm(HKM * s));
      depthLabel.sprite.position.set(RX, s * RY1 + off + 3, 0);
      reachLabel.set(`1 lifetime = ${fmtKm(reach * s)}${overshoot ? ' ↓' : ''}`);
      reachLabel.sprite.position.set(QX - 12.5, s * labelY + off, 0);
    },
  };
}
