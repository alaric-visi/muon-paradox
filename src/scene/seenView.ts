import * as THREE from 'three';
import { R } from '../config';
import type { Stage } from './stage';

/** Objects on this layer are what a muon can see in the "seen" view (Earth, atmosphere, stars, lights). */
export const SEEN_LAYER = 1;

/**
 * What a muon would actually photograph, looking ahead.
 *
 * In Earth's frame the Earth is at rest, so light-travel delays are trivial: render an
 * ordinary cube map from the muon's position. A camera moving at β sees each incoming
 * direction at a different angle (relativistic aberration): tan(θ′/2) = tan(θ/2) / k,
 * with k = √((1+β)/(1−β)). Remapping the cube map this way gives the moving muon's
 * view exactly. Penrose and Terrell's result follows: a sphere still has a circular
 * outline, so the Earth looks round, not flat.
 */
export class SeenView {
  private rt: THREE.WebGLCubeRenderTarget;
  private cube: THREE.CubeCamera;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mat: THREE.ShaderMaterial;
  /** Half the vertical field of view in use, radians (so the caption can quote it). */
  halfFov = 0.1;

  /** size: cube-map face resolution (lower on modest hardware). */
  constructor(size = 1024) {
    this.rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.cube = new THREE.CubeCamera(0.05, 4000, this.rt);
    this.cube.layers.set(SEEN_LAYER);
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        env: { value: this.rt.texture },
        k: { value: 1 },
        tanHalf: { value: 0.1 },
        aspect: { value: 1 },
        fwd: { value: new THREE.Vector3(0, -1, 0) },
        right: { value: new THREE.Vector3(1, 0, 0) },
        up: { value: new THREE.Vector3(0, 0, -1) },
      },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: /* glsl */ `
        uniform samplerCube env; uniform float k; uniform float tanHalf; uniform float aspect;
        uniform vec3 fwd; uniform vec3 right; uniform vec3 up;
        varying vec2 vUv;
        void main(){
          vec2 ndc = vUv * 2.0 - 1.0;
          vec2 p = vec2(ndc.x * aspect, ndc.y) * tanHalf;  // tan of the seen angle, by component
          float tp = length(p);
          float thSeen = atan(tp);
          float th = 2.0 * atan(k * tan(0.5 * thSeen));     // where that light came from, in Earth's frame
          vec2 az = tp > 0.0 ? p / tp : vec2(1.0, 0.0);
          vec3 dir = fwd * cos(th) + (right * az.x + up * az.y) * sin(th);
          gl_FragColor = textureCube(env, dir);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
  }

  /** Change the cube-map face resolution (quality setting). */
  setResolution(size: number): void {
    if (this.rt.width !== size) this.rt.setSize(size, size);
  }

  /**
   * Render the muon's-eye view through the stage's post-processing. The Earth group
   * must already be posed in Earth's frame. eyeY is the muon's height (scene units);
   * k the Doppler factor.
   */
  render(stage: Stage, eyeY: number, k: number): void {
    const { renderer, composer, camera } = stage;
    this.cube.position.set(0, eyeY, 0);
    this.cube.update(renderer, stage.scene);

    // Frame the Earth's apparent disc (in this not-to-scale scene) with some sky around it.
    const alpha = Math.asin(Math.min(1, R / (R + Math.max(eyeY, 0.01))));
    const seen = 2 * Math.atan(Math.tan(alpha / 2) / k);
    this.halfFov = Math.min(1.2, Math.max(seen * 1.9, 1e-7));
    this.mat.uniforms.k.value = k;
    this.mat.uniforms.tanHalf.value = Math.tan(this.halfFov);
    this.mat.uniforms.aspect.value = camera.aspect;

    const pass = composer.passes[0] as unknown as { scene: THREE.Scene; camera: THREE.Camera };
    const [scene0, cam0] = [pass.scene, pass.camera];
    pass.scene = this.quadScene;
    pass.camera = this.quadCam;
    composer.render();
    pass.scene = scene0;
    pass.camera = cam0;
  }
}
