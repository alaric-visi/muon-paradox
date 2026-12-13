import * as THREE from 'three';
import { HU, R, SUN, yGnd, yTop } from '../config';
import { SEEN_LAYER } from './seenView';

export interface Earth {
  /** Everything that belongs to the Earth's rest frame; scaled along y for length contraction. */
  group: THREE.Group;
  /** Atmosphere shell materials; their glow fades as the atmosphere flattens. */
  atmos: THREE.ShaderMaterial[];
  /** Sky glow seen from inside the atmosphere. */
  sky: THREE.ShaderMaterial;
}

const tex = (file: string, srgb: boolean): THREE.Texture => {
  const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/${file}`);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/**
 * NASA Blue Marble by day, Black Marble city lights by night, sun glint on water and a blue limb.
 * Normals use the inverse-transpose so lighting stays right when the Earth is squashed by γ.
 */
function earthMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      day: { value: tex('earth-day.webp', true) },
      lights: { value: tex('earth-lights.webp', false) },
      water: { value: tex('earth-water.webp', false) },
      sun: { value: SUN },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.);
        vW = w.xyz;
        vN = normalize(transpose(inverse(mat3(modelMatrix))) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D day; uniform sampler2D lights; uniform sampler2D water; uniform vec3 sun;
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        float d = dot(n, sun);
        float dayAmt = smoothstep(-0.10, 0.22, d);
        vec3 albedo = texture2D(day, vUv).rgb;
        vec3 col = albedo * (0.02 + 1.15 * max(d, 0.0));
        float wm = texture2D(water, vUv).r;
        vec3 h = normalize(sun + v);
        col += vec3(1.0, 0.93, 0.8) * pow(max(dot(n, h), 0.0), 160.0) * wm * 0.15 * dayAmt;
        float city = texture2D(lights, vUv).r;
        col += vec3(1.0, 0.68, 0.32) * city * 1.4 * (1.0 - dayAmt);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        col += vec3(0.28, 0.55, 1.0) * fres * (0.08 + 0.7 * smoothstep(-0.25, 0.5, d)) * 0.6;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Unit vector for latitude/longitude, matching three.js SphereGeometry's UV layout. */
function latLon(lat: number, lon: number): THREE.Vector3 {
  const phi = ((lon + 180) * Math.PI) / 180;
  const la = (lat * Math.PI) / 180;
  return new THREE.Vector3(-Math.cos(phi) * Math.cos(la), Math.sin(la), Math.sin(phi) * Math.cos(la));
}

/** Mount Washington, New Hampshire: where Frisch & Smith counted muons in 1963. */
export const LANDING_SITE = { lat: 44.2706, lon: -71.3033, name: 'Mount Washington, NH' };

/** Fresnel rim shell for the atmosphere. */
function atmosphereMaterial(col: number, power: number, amp: number) {
  return new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(col) }, p: { value: power }, a: { value: amp }, g: { value: 1 }, sun: { value: SUN } },
    vertexShader: /* glsl */ `
      varying vec3 n; varying vec3 v; varying vec3 wn;
      void main(){
        vec4 m = modelViewMatrix * vec4(position, 1.);
        n = normalize(normalMatrix * normal); v = normalize(-m.xyz);
        wn = normalize(transpose(inverse(mat3(modelMatrix))) * normal);
        gl_Position = projectionMatrix * m;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 c; uniform float p; uniform float a; uniform float g; uniform vec3 sun;
      varying vec3 n; varying vec3 v; varying vec3 wn;
      void main(){
        float lit = 0.22 + 0.78 * smoothstep(-0.35, 0.45, dot(normalize(wn), sun));
        float f = pow(1. - abs(dot(normalize(n), normalize(v))), p) * a * g * lit;
        gl_FragColor = vec4(c * f, f);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function points(arr: number[], mat: THREE.Material): THREE.Points {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
  return new THREE.Points(g, mat);
}

export function addLightsAndStars(scene: THREE.Scene): void {
  const amb = new THREE.AmbientLight(0x5070b0, 0.28);
  const sun = new THREE.DirectionalLight(0xcfe0ff, 1.6);
  sun.position.copy(SUN).multiplyScalar(200);
  amb.layers.enable(SEEN_LAYER);
  sun.layers.enable(SEEN_LAYER);
  scene.add(amb, sun);

  const p: number[] = [];
  const c: number[] = [];
  for (let i = 0; i < 2800; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(900 + Math.random() * 700);
    p.push(v.x, v.y, v.z);
    const t = 0.5 + Math.random() * 0.5;
    c.push(t * 0.8, t * 0.88, t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false }));
  stars.layers.enable(SEEN_LAYER);
  scene.add(stars);
}

/** Extra spin about the vertical, for a pleasing view of the day side. */
const GLOBE_YAW = 0;

export function buildEarth(scene: THREE.Scene): Earth {
  const group = new THREE.Group();
  scene.add(group);

  // The planet's centre sits at y = −R so the muons' landing point is the origin.
  const add = <T extends THREE.Object3D>(o: T): T => {
    o.position.y = -R;
    group.add(o);
    return o;
  };

  // The globe, turned so the landing site sits under the shower (at the top, +y).
  const globe = new THREE.Group();
  globe.quaternion.setFromUnitVectors(latLon(LANDING_SITE.lat, LANDING_SITE.lon), new THREE.Vector3(0, 1, 0));
  globe.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), GLOBE_YAW));
  add(globe);
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R, 192, 128), earthMaterial()));

  // A faint graticule over the real Earth keeps the "diagram" feel and shows the squash clearly.
  {
    const p: number[] = [];
    const rr = R * 1.004;
    const seg = (a: number[], b: number[]) => p.push(...a, ...b);
    for (let lat = -75; lat <= 75; lat += 15) {
      const y = rr * Math.sin((lat * Math.PI) / 180);
      const q = rr * Math.cos((lat * Math.PI) / 180);
      for (let i = 0; i < 120; i++) {
        const a1 = (i / 120) * Math.PI * 2;
        const a2 = ((i + 1) / 120) * Math.PI * 2;
        seg([q * Math.cos(a1), y, q * Math.sin(a1)], [q * Math.cos(a2), y, q * Math.sin(a2)]);
      }
    }
    for (let lo = 0; lo < 360; lo += 15) {
      const L = (lo * Math.PI) / 180;
      for (let i = 0; i < 72; i++) {
        const b1 = -Math.PI / 2 + (i / 72) * Math.PI;
        const b2 = -Math.PI / 2 + ((i + 1) / 72) * Math.PI;
        seg(
          [rr * Math.cos(b1) * Math.cos(L), rr * Math.sin(b1), rr * Math.cos(b1) * Math.sin(L)],
          [rr * Math.cos(b2) * Math.cos(L), rr * Math.sin(b2), rr * Math.cos(b2) * Math.sin(L)],
        );
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    globe.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x6fb8ff, transparent: true, opacity: 0.07, depthWrite: false })));
  }

  // Atmosphere: fresnel shells, blue to violet with height, plus an outer rim.
  const shells: [number, number, number, number][] = [
    [1 / 3, 0x3f9bff, 6, 0.2],
    [2 / 3, 0x5a74ff, 6, 0.18],
    [1, 0x7f62ff, 4, 0.5],
    [1.1, 0x6a4cff, 5, 0.16],
  ];
  const atmos = shells.map(([f, c, p, a]) => {
    const m = atmosphereMaterial(c, p, a);
    add(new THREE.Mesh(new THREE.SphereGeometry(R + HU * f, 128, 96), m));
    return m;
  });

  const sky = new THREE.ShaderMaterial({
    uniforms: { inside: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 wp;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float inside; varying vec3 wp;
      void main(){
        vec3 dir = normalize(wp - cameraPosition); float e = clamp(dir.y, 0., 1.);
        vec3 col = mix(vec3(.38, .62, 1.), vec3(.28, .12, .62), pow(e, .55));
        float a = inside * (.3 * (1. - e) + .06);
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
  });
  add(new THREE.Mesh(new THREE.SphereGeometry(R + HU, 96, 64), sky));

  // Air molecules, denser near the ground.
  {
    const p: number[] = [];
    for (let i = 0; i < 1600; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 30 * Math.sqrt(Math.random());
      const g = yGnd(r);
      const t = yTop(r);
      p.push(r * Math.cos(a), g + Math.random() ** 1.8 * (t - g), r * Math.sin(a));
    }
    group.add(points(p, new THREE.PointsMaterial({ color: 0x7fb8ff, size: 0.1, transparent: true, opacity: 0.22, depthWrite: false })));
  }

  // Visible from the muon's eye view: the globe and its atmosphere.
  globe.traverse((o) => o.layers.enable(SEEN_LAYER));
  for (const o of group.children) if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) o.layers.enable(SEEN_LAYER);

  return { group, atmos, sky };
}
