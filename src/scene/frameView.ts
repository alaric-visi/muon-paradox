import * as THREE from 'three';
import { HU, R, U } from '../config';
import { effGamma, sceneScale, state } from '../state';
import type { Annotations } from './annotations';
import type { Earth } from './earth';
import type { MuonSwarm } from './muons';
import type { Rulers } from './ruler';
import type { SpeedLines } from './speedLines';
import { FOG_AIR, FOG_SPACE, type Stage } from './stage';

const EARTH_CENTRE = new THREE.Vector3(0, -R, 0);

/**
 * Poses the whole scene as seen in frame kv (0 Earth, 1 muons; values between blend).
 * In the muons' frame the Earth group is squashed by 1/γ along the motion and rises past them.
 */
export class FrameView {
  private tmp = new THREE.Vector3();

  constructor(
    private stage: Stage,
    private earth: Earth,
    private muons: MuonSwarm,
    private speedLines: SpeedLines,
    private rulers: Rulers,
    private notes: Annotations,
  ) {}

  /** Short speed text for the velocity arrows, e.g. 0.998c. */
  betaText = '';

  apply(kv: number, showTag = false): void {
    const { camera, controls, fog } = this.stage;
    const { group, atmos, sky } = this.earth;
    const ge = effGamma();
    const s = sceneScale(kv);
    const off = kv * s * state.d * U;

    group.scale.y = s;
    group.position.y = off;
    group.updateMatrixWorld();
    for (const m of atmos) m.uniforms.g.value = 0.15 + 0.85 * s ** 0.6;

    const big = (1.05 + 0.35 * kv) * THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) / 45, 0.35, 1);
    this.muons.draw(kv, s, off, state.d, big, showTag || state.diagram || state.pick !== null, this.muons.highlight(state.pick));

    const amp = kv * (state.rel ? Math.min(1, 0.25 + Math.log10(ge) * 0.5) : 0.5);
    this.speedLines.update(amp, state.clock);

    this.rulers.update(s, off);
    this.notes.update(kv, s, off, state.d, this.betaText, state.cam === 'ground' || state.cam === 'rider');

    // Inside-the-atmosphere glow and haze.
    const local = this.tmp.copy(camera.position);
    group.worldToLocal(local);
    const dist = local.distanceTo(EARTH_CENTRE);
    const inside = THREE.MathUtils.smoothstep(R + HU * 1.05 - dist, 0, HU * 0.35);
    sky.uniforms.inside.value = inside;
    fog.density = 0.0009 + inside * 0.01;
    fog.color.lerpColors(FOG_SPACE, FOG_AIR, inside);
  }
}
