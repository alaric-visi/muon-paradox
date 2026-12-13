import * as THREE from 'three';

const COUNT = 420;

export interface SpeedLines {
  /** amp 0 hides them; they only show in the muons' frame, where air streams upward past the muons. */
  update(amp: number, clock: number): void;
}

export function createSpeedLines(scene: THREE.Scene): SpeedLines {
  const lines = Array.from({ length: COUNT }, () => {
    const a = Math.random() * Math.PI * 2;
    const r = 8 + 40 * Math.sqrt(Math.random());
    return { x: r * Math.cos(a), z: r * Math.sin(a), ph: Math.random(), len: 1.5 + Math.random() * 3, sp: 0.7 + Math.random() * 0.6 };
  });
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(COUNT * 6), 3);
  const col = new THREE.BufferAttribute(new Float32Array(COUNT * 6), 3);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', col);
  scene.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));

  return {
    update(amp, clock) {
      const pa = pos.array as Float32Array;
      const ca = col.array as Float32Array;
      for (let i = 0; i < COUNT; i++) {
        const q = lines[i];
        const u = (q.ph + clock * 0.55 * q.sp) % 1;
        const y0 = -4 + u * 34;
        const a = amp * Math.sin(u * Math.PI) * 0.7;
        pa.set([q.x, y0 - q.len, q.z, q.x, y0, q.z], i * 6);
        ca.set([0, 0, 0, 0.3 * a, 0.5 * a, 0.75 * a], i * 6);
      }
      pos.needsUpdate = col.needsUpdate = true;
    },
  };
}
