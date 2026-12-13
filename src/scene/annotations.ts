import * as THREE from 'three';
import { HU, R, U, yTop } from '../config';
import { HKM } from '../physics';
import { fmtKm } from '../ui/format';
import { textSprite } from './textures';

/** Where the altitude rings are drawn, around the shower, and where their labels sit (by the ruler). */
const RING_R = 17.5;
const LABEL_X = -17.2;
const ALTITUDES = [5, 10];

export interface Annotations {
  /** kv: frame blend; s: length scale; off: Earth offset; d: km descended; beta: speed; rel: relativity on. */
  update(kv: number, s: number, off: number, d: number, betaText: string, closeUp: boolean): void;
}

/**
 * Altitude rings at 5 and 10 km (in the Earth group, so they contract), labelled with
 * their height as measured in the current frame, plus velocity arrows that hand over
 * from "muons moving down" to "Earth moving up" as the frame flips.
 */
export function createAnnotations(scene: THREE.Scene, earthGroup: THREE.Group): Annotations {
  const ringMat = new THREE.LineDashedMaterial({ color: 0xffcf9a, transparent: true, opacity: 0.35, dashSize: 0.9, gapSize: 0.6 });
  const ringYs = ALTITUDES.map((km) => Math.sqrt((R + km * U) ** 2 - RING_R ** 2) - R);
  ringYs.forEach((y) => {
    const pts = Array.from({ length: 129 }, (_, i) => {
      const a = (i / 128) * Math.PI * 2;
      return new THREE.Vector3(RING_R * Math.cos(a), y, RING_R * Math.sin(a));
    });
    const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat);
    ring.computeLineDistances();
    earthGroup.add(ring);
  });
  const labels = ALTITUDES.map(() => {
    const l = textSprite('#ffcf9a', 320, 72, '600 34px "Space Grotesk",Inter,sans-serif');
    l.sprite.scale.set(8, 1.8, 1);
    scene.add(l.sprite);
    return l;
  });

  // Velocity arrows: muons (cyan, pointing down) in Earth's frame; Earth (white, pointing up) in the muons'.
  const mkArrow = (dir: THREE.Vector3, col: number) => {
    const a = new THREE.ArrowHelper(dir, new THREE.Vector3(), 9, col, 2.2, 1.3);
    for (const m of [a.line.material, a.cone.material] as THREE.Material[]) {
      m.transparent = true;
      m.depthTest = false;
    }
    scene.add(a);
    return a;
  };
  const muonArrow = mkArrow(new THREE.Vector3(0, -1, 0), 0x5ff2ff);
  const earthArrow = mkArrow(new THREE.Vector3(0, 1, 0), 0xffffff);
  const muonLabel = textSprite('#5ff2ff', 420, 72, '600 34px "Space Grotesk",Inter,sans-serif');
  const earthLabel = textSprite('#ffffff', 420, 72, '600 34px "Space Grotesk",Inter,sans-serif');
  for (const l of [muonLabel, earthLabel]) {
    l.sprite.scale.set(10.5, 1.8, 1);
    scene.add(l.sprite);
  }
  const setAlpha = (a: THREE.ArrowHelper, alpha: number) => {
    a.visible = alpha > 0.02;
    (a.line.material as THREE.Material).opacity = alpha;
    (a.cone.material as THREE.Material).opacity = alpha;
  };

  return {
    update(kv, s, off, d, betaText, closeUp) {
      // Altitude labels, in this frame's units; hidden when squashed too close to read.
      const spacing = 5 * U * s;
      labels.forEach((l, i) => {
        l.set(s > 0.999 ? `${ALTITUDES[i]} km` : fmtKm(ALTITUDES[i] * s));
        l.sprite.position.set(LABEL_X, s * ringYs[i] + off, 0);
        l.sprite.visible = spacing > 2.2 && !closeUp;
      });

      // The muon cohort's current height, and the ground's.
      const yMuons = s * (yTop(0) - Math.min(d, HKM) * U) + off;
      const ax = 15.5;
      muonArrow.position.set(ax, yMuons + 4, 0);
      setAlpha(muonArrow, closeUp ? 0 : 1 - kv);
      muonLabel.set(`muons ${betaText} ↓`);
      muonLabel.sprite.position.set(ax + 6.5, yMuons + 1, 0);
      muonLabel.sprite.material.opacity = 1 - kv;
      muonLabel.sprite.visible = kv < 0.98 && !closeUp;

      const yEarth = off + Math.min(6, s * HU * 0.25);
      earthArrow.position.set(ax, yEarth - 3, 0);
      setAlpha(earthArrow, closeUp ? 0 : kv);
      earthLabel.set(`Earth ${betaText} ↑`);
      earthLabel.sprite.position.set(ax + 6.5, yEarth + 2, 0);
      earthLabel.sprite.material.opacity = kv;
      earthLabel.sprite.visible = kv > 0.02 && !closeUp;
    },
  };
}
