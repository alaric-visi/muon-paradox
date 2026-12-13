import * as THREE from 'three';
import { FADE, N, SPREAD, U, yGnd, yTop } from '../config';
import { sampleDecayTime } from '../physics';
import { reduceMotion, state } from '../state';
import { GLOW, RING } from './textures';

export const MuonStatus = { Flying: 0, Decayed: 1, Landed: 2 } as const;
export type MuonStatus = (typeof MuonStatus)[keyof typeof MuonStatus];

export interface Muon {
  x: number;
  z: number;
  /** Start height (top of atmosphere) and ground height, scene units, Earth frame. */
  ys: number;
  yg: number;
  /** Path length to the ground, km. */
  path: number;
  /** Decay time in the muon's own frame, μs. Shared by both frames. */
  td: number;
  /** Directions of the electron and the two neutrinos. */
  dirs: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
  st: MuonStatus;
  /** Fade progress of a decay, 0–1. */
  f: number;
  /** Earth-frame km travelled before decaying. */
  dDec: number;
}

const COL = {
  fly: new THREE.Color(0x5ff2ff),
  dec: new THREE.Color(0xff8a3d),
  land: new THREE.Color(0xfff07a),
};

const ELECTRON_RGB = [1, 0.9, 0.78];
const NEUTRINO_RGB = [0.62, 0.48, 1];

function segments(scene: THREE.Scene, n: number, opacity: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })));
  return g;
}

const additiveSprite = (color: number) =>
  new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));

/** The muon shower: one shared set of random decay times, drawn in either frame. */
export class MuonSwarm {
  muons: Muon[] = [];
  private sprites: THREE.Sprite[] = [];
  private bursts: THREE.Sprite[] = [];
  private rings: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[] = [];
  private trails: THREE.BufferGeometry;
  private products: THREE.BufferGeometry;
  /** Bright short tails behind flying muons; they shrink to nothing in the muons' own frame. */
  private tails: THREE.BufferGeometry;
  private tmp = new THREE.Vector3();
  private down = new THREE.Vector3(0, -1, 0);
  /** One muon highlighted in Compare, so you can watch the same muon in both frames. */
  private tagIndex = 0;
  /** Muon to ring: one picked by the viewer, or the default tagged one. */
  highlight(pick: number | null): number {
    return pick ?? this.tagIndex;
  }
  /** Index of the visible muon under the ray, or null. */
  pickAt(ray: THREE.Raycaster): number | null {
    const hits = ray.intersectObjects(this.sprites.filter((s) => s.visible), false);
    return hits.length ? this.sprites.indexOf(hits[0].object as THREE.Sprite) : null;
  }
  private tagRing = new THREE.Sprite(new THREE.SpriteMaterial({ map: RING, color: 0xffffff, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));

  constructor(scene: THREE.Scene, earthGroup: THREE.Group) {
    const ringGeo = new THREE.RingGeometry(0.7, 1, 48);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < N; i++) {
      const s = additiveSprite(0x5ff2ff);
      scene.add(s);
      this.sprites.push(s);
      const b = additiveSprite(0xffb27a);
      b.visible = false;
      scene.add(b);
      this.bursts.push(b);
      const r = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0xfff07a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
      );
      r.visible = false;
      earthGroup.add(r); // impact ripples sit on the ground, so they contract with it
      this.rings.push(r);
    }
    this.trails = segments(scene, N, 0.9);
    this.products = segments(scene, N * 3, 1);
    this.tails = segments(scene, N, 1);
    this.tagRing.visible = false;
    scene.add(this.tagRing);
  }

  spawn(): void {
    const rdir = () => new THREE.Vector3().randomDirection();
    this.muons = [];
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = SPREAD * Math.sqrt(Math.random());
      const x = r * Math.cos(a);
      const z = r * Math.sin(a);
      const ys = yTop(r);
      const yg = yGnd(r);
      this.muons.push({ x, z, ys, yg, path: (ys - yg) / U, td: sampleDecayTime(), dirs: [rdir(), rdir(), rdir()], st: MuonStatus.Flying, f: 0, dDec: 1e9 });
      this.rings[i].position.set(x, yg + 0.05, z);
    }
    // Tag a muon near the front of the shower and close to its centre line, so it isn't hidden in the crowd.
    const score = (m: Muon) => m.z - 2 * Math.abs(m.x);
    let best = 0;
    for (let i = 1; i < N; i++) if (score(this.muons[i]) > score(this.muons[best])) best = i;
    this.tagIndex = best;
  }

  /**
   * Frame-independent bookkeeping: after the muons have descended d km (Earth frame),
   * which have decayed and which have landed. ge is the γ in use, v the speed in km/μs.
   */
  simulate(d: number, ge: number, v: number): { flying: number; landed: number } {
    let flying = 0;
    let landed = 0;
    for (const m of this.muons) {
      m.dDec = m.td * ge * v;
      m.st = MuonStatus.Flying;
      m.f = 0;
      if (m.dDec < m.path && d >= m.dDec) {
        m.st = MuonStatus.Decayed;
        m.f = Math.min(1, (d - m.dDec) / FADE);
      } else if (d >= m.path) m.st = MuonStatus.Landed;
      if (m.st === MuonStatus.Flying) flying++;
      else if (m.st === MuonStatus.Landed) landed++;
    }
    return { flying, landed };
  }

  /**
   * Draw in frame kv (0 Earth, 1 muons). s is the length scale along the motion,
   * off the vertical offset of the Earth group, d the descent so far, big the sprite size.
   */
  draw(kv: number, s: number, off: number, d: number, big: number, showTag: boolean, tagIndex: number = this.tagIndex): void {
    const tp = this.trails.attributes.position.array as Float32Array;
    const tc = this.trails.attributes.color.array as Float32Array;
    const pp = this.products.attributes.position.array as Float32Array;
    const pc = this.products.attributes.color.array as Float32Array;
    const qp = this.tails.attributes.position.array as Float32Array;
    const qc = this.tails.attributes.color.array as Float32Array;
    const tailLen = (1 - kv) * 2.6 * big;
    qc.fill(0);
    const { tmp, down } = this;
    pc.fill(0);

    for (let i = 0; i < N; i++) {
      const m = this.muons[i];
      const { st, f } = m;
      const y = s * (m.ys - Math.min(d, m.path) * U) + off;
      const sp = this.sprites[i];
      sp.position.set(m.x, y, m.z);
      if (st === MuonStatus.Flying) {
        sp.visible = true;
        sp.material.color.copy(COL.fly);
        sp.material.opacity = 1;
        sp.scale.setScalar(big);
      } else if (st === MuonStatus.Landed) {
        sp.visible = true;
        sp.material.color.copy(COL.land);
        sp.material.opacity = 0.95;
        sp.scale.setScalar(big * 0.8);
      } else {
        sp.visible = f < 0.35;
        sp.material.color.copy(COL.dec);
        sp.material.opacity = 1 - f / 0.35;
        sp.scale.setScalar(big);
      }

      // Decay flash, at the decay point.
      const b = this.bursts[i];
      b.visible = st === MuonStatus.Decayed && f < 0.5;
      const oy = s * (m.ys - m.dDec * U) + kv * s * m.dDec * U;
      if (b.visible) {
        b.position.set(m.x, oy, m.z);
        b.scale.setScalar(1 + f * 6);
        b.material.opacity = (1 - f / 0.5) * 0.9;
      }

      // Electron + two neutrinos, forward-boosted (downward) in Earth's frame.
      if (st === MuonStatus.Decayed && f < 1) {
        for (let j = 0; j < 3; j++) {
          tmp.copy(m.dirs[j]).addScaledVector(down, 2.2 * (1 - kv)).normalize();
          const L = f * (j ? 11 : 7.5);
          const tail = Math.max(0, L - (j ? 5 : 3));
          const fade = (1 - f) * (j ? 0.45 : 1);
          const o = (i * 3 + j) * 6;
          pp.set([m.x + tmp.x * tail, oy + tmp.y * tail, m.z + tmp.z * tail, m.x + tmp.x * L, oy + tmp.y * L, m.z + tmp.z * L], o);
          const c = j ? NEUTRINO_RGB : ELECTRON_RGB;
          pc.set([0, 0, 0, c[0] * fade, c[1] * fade, c[2] * fade], o);
        }
      }

      // Impact ripple.
      const rg = this.rings[i];
      rg.visible = st === MuonStatus.Landed && d - m.path < 1.8;
      if (rg.visible) {
        const g = (d - m.path) / 1.8;
        rg.scale.set(0.5 + g * 4.5, 1, 0.5 + g * 4.5);
        rg.material.opacity = (1 - g) * 0.9;
      }

      // Comet tail (flying muons only).
      if (st === MuonStatus.Flying && tailLen > 0.01) {
        qp.set([m.x, y, m.z, m.x, y + tailLen, m.z], i * 6);
        qc.set([COL.fly.r, COL.fly.g, COL.fly.b, 0, 0, 0], i * 6);
      }

      // Trail from the top of the atmosphere.
      const col = st === MuonStatus.Decayed ? COL.dec : st === MuonStatus.Landed ? COL.land : COL.fly;
      const fd = st === MuonStatus.Decayed ? (1 - f) * 0.5 : 0.75;
      tp.set([m.x, s * m.ys + off, m.z, m.x, y, m.z], i * 6);
      tc.set([0, 0, 0, col.r * fd, col.g * fd, col.b * fd], i * 6);
    }

    // Tag: a pulsing ring that follows the muon, or stays at its decay point while the decay fades.
    const tm = this.muons[tagIndex];
    const tagOn = showTag && (tm.st !== MuonStatus.Decayed || tm.f < 1);
    this.tagRing.visible = tagOn;
    if (tagOn) {
      const ty = tm.st === MuonStatus.Decayed ? s * (tm.ys - tm.dDec * U) + kv * s * tm.dDec * U : s * (tm.ys - Math.min(d, tm.path) * U) + off;
      const fade = tm.st === MuonStatus.Decayed ? 1 - tm.f : 1;
      const pulse = reduceMotion || state.still ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
      this.tagRing.position.set(tm.x, ty, tm.z);
      this.tagRing.scale.setScalar(big * (4.2 + pulse * 0.8));
      this.tagRing.material.opacity = (0.75 + 0.25 * pulse) * fade;
    }

    this.trails.attributes.position.needsUpdate = this.trails.attributes.color.needsUpdate = true;
    this.products.attributes.position.needsUpdate = this.products.attributes.color.needsUpdate = true;
    this.tails.attributes.position.needsUpdate = this.tails.attributes.color.needsUpdate = true;
  }
}
