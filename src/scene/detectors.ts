import * as THREE from 'three';
import { R, SPREAD } from '../config';
import { MuonStatus, type Muon } from './muons';

const TILE = 2.1;
const GAP = 0.28;
const FLASH = 1.6; // km of descent a hit stays lit for
const BASE = new THREE.Color(0x15293b);
const HIT = new THREE.Color(0xfff07a);

/**
 * A grid of detector panels on the ground under the shower. Each panel flashes when a
 * muon lands in it; this is how muons are actually counted at sea level.
 */
export class DetectorArray {
  private mesh: THREE.InstancedMesh;
  private cells: { x: number; z: number }[] = [];
  private seen = new Set<number>();
  private col = new THREE.Color();

  constructor(earthGroup: THREE.Group) {
    const n = Math.ceil((SPREAD + 1) / (TILE + GAP));
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const x = i * (TILE + GAP);
        const z = j * (TILE + GAP);
        if (Math.hypot(x, z) <= SPREAD + 1) this.cells.push({ x, z });
      }
    const geo = new THREE.PlaneGeometry(TILE, TILE);
    geo.rotateX(-Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }), this.cells.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    this.cells.forEach((c, k) => {
      // Sit each panel on the curved ground, facing outwards.
      const nrm = new THREE.Vector3(c.x, Math.sqrt(R * R - c.x * c.x - c.z * c.z), c.z).normalize();
      q.setFromUnitVectors(up, nrm);
      m.compose(new THREE.Vector3(nrm.x * R, nrm.y * R - R + 0.04, nrm.z * R), q, new THREE.Vector3(1, 1, 1));
      this.mesh.setMatrixAt(k, m);
      this.mesh.setColorAt(k, BASE);
    });
    this.mesh.renderOrder = 1;
    earthGroup.add(this.mesh);
  }

  /** A new run: forget which muons have already been counted. */
  reset(): void {
    this.seen.clear();
  }

  private cellOf(m: Muon): number {
    let best = 0;
    let bd = Infinity;
    this.cells.forEach((c, k) => {
      const dd = (c.x - m.x) ** 2 + (c.z - m.z) ** 2;
      if (dd < bd) {
        bd = dd;
        best = k;
      }
    });
    return best;
  }

  /** Light up panels hit recently; returns how many muons landed since the last call. */
  update(muons: Muon[], d: number): number {
    const glow = new Float32Array(this.cells.length);
    let fresh = 0;
    muons.forEach((m, i) => {
      if (m.st !== MuonStatus.Landed) return;
      const age = d - m.path;
      if (!this.seen.has(i)) {
        this.seen.add(i);
        fresh++;
      }
      if (age < FLASH) {
        const k = this.cellOf(m);
        glow[k] = Math.max(glow[k], 1 - age / FLASH);
      }
    });
    glow.forEach((g, k) => this.mesh.setColorAt(k, this.col.copy(BASE).lerp(HIT, g)));
    this.mesh.instanceColor!.needsUpdate = true;
    return fresh;
  }
}
