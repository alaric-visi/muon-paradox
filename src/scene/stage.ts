import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const FOG_SPACE = new THREE.Color(0x02040a);
export const FOG_AIR = new THREE.Color(0x0b1838);

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  fog: THREE.FogExp2;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  grain: ShaderPass;
  /** Change the render resolution (device pixels per CSS pixel). */
  setQuality(pixelRatio: number): void;
  quality(): number;
}

const grainShader = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float t; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      c.rgb += (h(vUv * 900. + t) - .5) * .04;      // film grain
      vec2 q = vUv - .5; c.rgb *= 1. - dot(q, q) * .85; // vignette
      gl_FragColor = c;
    }`,
};

/** Renderer, scene, camera, orbit controls and the post-processing chain. */
export function createStage(host: HTMLElement, onUserOrbit: () => void): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);
  const fog = new THREE.FogExp2(0x02040a, 0.0009);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.2, 4000);
  camera.position.set(64, 50, 88);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxDistance = 700;
  controls.minDistance = 2;
  controls.addEventListener('start', onUserOrbit);

  // Multisampled HDR target, so edges stay smooth through the post-processing chain.
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.8, 0.45, 0.62);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grain = new ShaderPass(grainShader);
  composer.addPass(grain);

  const resize = () => {
    const c = renderer.domElement;
    const w = c.clientWidth;
    const h = c.clientHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(renderer.domElement);

  return {
    renderer, scene, fog, camera, controls, composer, bloom, grain,
    setQuality(pr) {
      renderer.setPixelRatio(pr);
      resize();
    },
    quality: () => renderer.getPixelRatio(),
  };
}
