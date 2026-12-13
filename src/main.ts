import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import './style.css';
import { announce, announceLater, setSceneElement } from './ui/announce';
import { redrawAllLabels } from './scene/textures';
import { fmtEnergy, fmtGamma, fmtKm, fmtNum, oneIn, fmtUs } from './ui/format';
import { DEND, DUR, N } from './config';
import { $ } from './dom';
import { accounts, C, energyToSlider, gammaFromEnergy, HKM, sliderToEnergy, TEXTBOOK_ENERGY } from './physics';
import { aimCamera } from './scene/cameraRig';
import { addLightsAndStars, buildEarth } from './scene/earth';
import { FrameView } from './scene/frameView';
import { MuonSwarm } from './scene/muons';
import { createRulers } from './scene/ruler';
import { createSpeedLines } from './scene/speedLines';
import { createStage } from './scene/stage';
import { blip, click, whoosh } from './audio';
import { createAnnotations } from './scene/annotations';
import { DetectorArray } from './scene/detectors';
import { SeenView } from './scene/seenView';
import { aberrate, dopplerK, earthAngularRadius } from './physics';
import { U, yTop } from './config';
import { fmtBeta } from './ui/format';
import { Hud } from './ui/hud';
import { bindInput, type Actions } from './ui/input';
import { Tour } from './ui/tour';
import { Board } from './ui/board';
import { Certificate } from './ui/certificate';
import { measureOcclusion } from './ui/layout';
import { SpacetimeView } from './ui/spacetimeView';
import * as THREE from 'three';
import { effGamma, fudgeK, reduceMotion, state, type CamMode, type Frame } from './state';

// ---------- build ----------
import { params, seedRandom } from './params';
if (params.seed !== null) seedRandom(params.seed);
state.still = params.still;

const view = $('view');
const stage = createStage(view, () => actions.setCam('free'));
$('load').remove();
addLightsAndStars(stage.scene);
const earth = buildEarth(stage.scene);
const muons = new MuonSwarm(stage.scene, earth.group);
const rulers = createRulers(stage.scene, earth.group);
const detectors = new DetectorArray(earth.group);
// Modest hardware (few cores, or a touch-first device): start at a lower resolution.
const modest = navigator.hardwareConcurrency <= 4 || matchMedia('(pointer: coarse)').matches;
const seenView = new SeenView(modest ? 512 : 1024);
if (modest) stage.setQuality(1);
setSceneElement(stage.renderer.domElement);
document.fonts?.ready.then(redrawAllLabels);

// Keep the stage filling the window under a header of any height.
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--hdr', `${Math.ceil(e.target.getBoundingClientRect().height)}px`)).observe(document.querySelector('.top')!);

/** A sentence describing what the scene shows now, for screen readers. */
function describe(): string {
  const a = accounts(state.gamma);
  const lt = state.rel ? a.lifetimes : a.newtonLifetimes;
  if (!state.rel) return `Relativity off. Newton's version: the trip lasts ${fmtNum(lt)} muon lifetimes, so only ${oneIn(a.newtonSurvival)} should reach the ground. Real detectors count far more.`;
  const head = `${fmtEnergy(a.energy)} muons, γ ${fmtGamma(a.gamma)}.`;
  if (state.compare) return `${head} Compare: Earth's frame on the left, the muons' on the right. Both say the trip lasts ${fmtNum(lt)} lifetimes.`;
  if (state.kT === 1)
    return `${head} Muons' frame: the muons are at rest and the Earth rushes up. The atmosphere is ${fmtKm(a.contractedDepth)} deep and the Earth is ${fmtKm(a.earthThickness)} thick: flat. The trip lasts ${fmtUs(a.muonTrip)} on the muons' clocks, ${fmtNum(lt)} lifetimes, so ${oneIn(a.survival)} should reach the ground.`;
  return `${head} Earth's frame: the atmosphere is 15 km deep, and the muons' clocks run slow by ${fmtGamma(a.gamma)}. The trip lasts ${fmtUs(a.earthTrip)}, ${fmtNum(lt)} of their slowed lifetimes, so ${oneIn(a.survival)} should reach the ground.`;
}
const frameView = new FrameView(stage, earth, muons, createSpeedLines(stage.scene), rulers, createAnnotations(stage.scene, earth.group));
const hud = new Hud();
let certificate: Certificate;
const diagram = new SpacetimeView($<HTMLCanvasElement>('stC'), () => muons.muons, () => muons.highlight(state.pick));

// ---------- actions ----------
/** Energies marked on the slider: the textbook 0.998c, a typical sea-level 4 GeV, and 1 TeV. */
const PRESETS = [TEXTBOOK_ENERGY, 4, 1000];

let lastDecayed = 0;
function restart(): void {
  lastDecayed = 0;
  state.pick = null;
  muons.spawn();
  detectors.reset();
  state.d = 0;
  state.hold = 0;
}

/** Readouts and rulers that depend on energy, relativity and any suspect being tested. No restart. */
function refreshDerived(a = accounts(state.gamma)): void {
  hud.setAccounts(a);
  diagram.setAccounts(a);
  frameView.betaText = fmtBeta(a.beta, 1 - a.beta || 1e-16);
  rulers.setReach(state.rel ? a.reachEarth : a.reachMuon * fudgeK());
}

const actions: Actions = {
  setFrame(f: Frame) {
    const was: Frame = state.compare ? 2 : state.kT;
    if (f === was) return;
    state.compare = f === 2;
    hud.showFrame(f);
    if (f !== 2) {
      state.kT = f;
      if (reduceMotion) state.k = f;
      state.heroT = 1;
      whoosh(f === 1);
    } else whoosh(true);
    announce(describe());
    if ((state.cam !== 'rider' && state.cam !== 'ground') || state.compare) actions.setCam('side');
  },
  setCam(c: CamMode) {
    // The muon's-eye view only makes sense riding with the muons, with relativity on.
    if (c === 'seen') {
      if (!state.rel) actions.toggleRelativity();
      if (state.compare || state.kT !== 1) actions.setFrame(1);
      state.k = 1; // go straight there: the seen view is drawn from the muons' frame
    }
    state.cam = c;
    stage.controls.enabled = c !== 'seen';
    $('stage').classList.toggle('seeing', c === 'seen');
    $('seenCap').hidden = c !== 'seen';
    if (c === 'seen') announce("Muon's-eye view: what a muon would actually see looking ahead. The Earth still looks round, a small disc ahead, because of relativistic aberration. Flat is what the muons measure; round is what they see.", false);
    hud.showCamera();
  },
  setPlay(p: boolean) {
    state.playing = p;
    const btn = $('play');
    btn.textContent = p ? '❚❚' : '▶';
    btn.setAttribute('aria-label', p ? 'Pause' : 'Play');
  },
  setSpeed() {
    // The slider moves in steps of 0.001 (in log energy), so snap to the marked presets exactly:
    // otherwise "0.998c" comes out 0.02% off and readouts disagree with the tour's figures.
    const sv = Number($<HTMLInputElement>('spd').value);
    const preset = PRESETS.find((e) => Math.abs(energyToSlider(e) - sv) < 0.0006);
    state.energy = preset ?? sliderToEnergy(sv);
    state.gamma = gammaFromEnergy(state.energy);
    const a = accounts(state.gamma);
    state.beta = a.beta;
    refreshDerived(a);
    restart();
    announceLater(describe);
  },
  setFudge(kind, k) {
    state.fudge = kind ? { kind, k } : null;
    refreshDerived(accounts(state.gamma));
  },
  replay() {
    restart();
    actions.setPlay(true);
  },
  toggleRelativity() {
    state.rel = !state.rel;
    if (!state.rel && state.cam === 'seen') actions.setCam('side');
    const b = $('rel');
    b.textContent = state.rel ? 'Relativity on' : 'Relativity off';
    b.setAttribute('aria-pressed', String(state.rel));
    actions.setSpeed();
  },
  toggleMaths() {
    state.maths = !state.maths;
    $('mth').setAttribute('aria-pressed', String(state.maths));
    hud.showMaths();
  },
  toggleDiagram() {
    state.diagram = !state.diagram;
    $('st').hidden = !state.diagram;
    $('stGo').setAttribute('aria-pressed', String(state.diagram));
    measureOcclusion();
  },
  toggleClean() {
    const on = $('stage').classList.toggle('clean');
    announce(on ? 'Clean view: secondary panels hidden. Press H to bring them back.' : 'All panels shown.', false);
  },
  flip() {
    actions.setFrame(state.compare ? 0 : state.kT === 1 ? 0 : 1);
  },
  openCertificate() {
    certificate.open();
  },
  openHelp() {
    const d = $<HTMLDialogElement>('help');
    if (!d.open) d.showModal();
  },
  toggleSound() {
    state.sound = !state.sound;
    $('snd').setAttribute('aria-pressed', String(state.sound));
    if (state.sound) whoosh(true);
  },
};

let lastCaption = '';
/** Numbers for the real Earth (the picture is not to scale). */
function seenCaption(k: number): void {
  const h = Math.max(0.05, HKM - Math.min(state.d, HKM));
  const a = earthAngularRadius(h);
  const deg = (x: number) => (x * 360) / Math.PI; // full angle from a half-angle, in degrees
  const seen = deg(aberrate(a, k));
  const seenTxt = seen >= 1 ? `${seen.toFixed(1)}°` : seen >= 1 / 60 ? `${(seen * 60).toFixed(1)}′` : `${(seen * 3600).toPrecision(2)}″`;
  const kTxt = k < 100 ? k.toFixed(0) : Math.round(k).toLocaleString('en-GB');
  const txt = `${h.toFixed(1)} km up, the Earth would fill ${deg(a).toFixed(0)}° of the view of a muon at rest. Moving at this speed, the light from it bunches up ahead: it shrinks to a disc ${seenTxt} across. Still a circle, not a pancake (Penrose–Terrell). Flat is what the muons measure; round is what they see. Real-Earth numbers; picture not to scale; colours not Doppler-shifted (they would be blue-shifted about ×${kTxt}).`;
  if (txt !== lastCaption) {
    lastCaption = txt;
    $('seenTxt').textContent = txt;
  }
}

// ---------- adaptive resolution: hold the frame rate on slower machines ----------
const MAX_PR = Math.min(devicePixelRatio, 1.75);
const MIN_PR = Math.min(1, MAX_PR);
let perfFrames = 0;
let perfTime = 0;
let perfCooldown = 2;
function adaptQuality(rawDt: number): void {
  if (document.hidden || rawDt > 0.25) return; // ignore tab switches and stalls
  perfFrames++;
  perfTime += rawDt;
  perfCooldown -= rawDt;
  if (perfFrames < 60 || perfCooldown > 0) return;
  const avg = perfTime / perfFrames;
  perfFrames = perfTime = 0;
  const pr = stage.quality();
  if (avg > 1 / 40 && pr > MIN_PR) stage.setQuality(Math.max(MIN_PR, pr - 0.25));
  else if (avg < 1 / 57 && pr < MAX_PR) stage.setQuality(Math.min(MAX_PR, pr + 0.25));
  else return;
  perfCooldown = 3;
}

// ---------- graphics quality: auto (adaptive), high, low; remembered between visits ----------
type Quality = 'auto' | 'high' | 'low';
let quality: Quality = 'auto';
try {
  const saved = localStorage.getItem('muon.quality');
  if (saved === 'high' || saved === 'low') quality = saved;
} catch {
  // storage unavailable: stay on auto
}
function setQualityMode(q: Quality): void {
  quality = q;
  try {
    localStorage.setItem('muon.quality', q);
  } catch {
    // ignore
  }
  stage.bloom.enabled = q !== 'low';
  seenView.setResolution(q === 'low' || (q === 'auto' && modest) ? 512 : 1024);
  if (q === 'high') stage.setQuality(MAX_PR);
  else if (q === 'low') stage.setQuality(Math.min(1, MAX_PR));
  else stage.setQuality(modest ? 1 : MAX_PR);
  for (const r of document.querySelectorAll<HTMLInputElement>('#quality input')) r.checked = r.value === q;
}
for (const r of document.querySelectorAll<HTMLInputElement>('#quality input')) r.addEventListener('change', () => setQualityMode(r.value as Quality));
setQualityMode(quality);

// ---------- URL parameters (testing and profiling) ----------
function applyParams(): void {
  if (params.energy !== null) setEnergy(Math.min(1000, Math.max(1, params.energy)));
  if (params.relOff) setRelativity(false);
  if (params.frame === 0 || params.frame === 1 || params.frame === 2) {
    actions.setFrame(params.frame);
    state.k = state.kT;
  }
  const cams = ['wide', 'side', 'rider', 'ground', 'planet', 'seen'];
  if (params.cam && cams.includes(params.cam)) actions.setCam(params.cam as CamMode);
  if (params.t !== null) {
    state.d = Math.min(1, Math.max(0, params.t)) * HKM;
    actions.setPlay(false);
  }
  if (state.still) {
    stage.grain.enabled = false;
    stage.setQuality(1);
    state.heroT = 0;
    $('hero').style.opacity = '0';
  }
  // Tests wait for this: fonts loaded and a few frames drawn.
  document.fonts.ready.then(() => {
    let n = 0;
    const tick = () => (++n >= 4 ? ((window as unknown as { __ready: boolean }).__ready = true) : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  });
}

/** ?fps: a small frame-rate and resolution readout, for profiling. */
const fpsEl = params.fps ? Object.assign(document.createElement('div'), { className: 'fps' }) : null;
if (fpsEl) $('stage').append(fpsEl);
let fpsT = 0;
let fpsN = 0;
function fpsMeter(rawDt: number): void {
  if (!fpsEl) return;
  fpsT += rawDt;
  fpsN++;
  if (fpsT < 0.5) return;
  fpsEl.textContent = `${Math.round(fpsN / fpsT)} fps · ${stage.quality().toFixed(2)}× · ${state.cam === 'seen' ? 'muon’s eye (7 renders)' : 'scene'}`;
  fpsT = fpsN = 0;
}

// ---------- loop ----------
let last = performance.now();
function frame(now: number): void {
  const rawDt = (now - last) / 1000;
  const dt = Math.min(0.05, rawDt);
  last = now;
  if (!state.still && quality === 'auto') adaptQuality(rawDt);
  if (state.still) state.k = state.kT;
  fpsMeter(rawDt);

  const trans = Math.min(1, Math.abs(state.kT - state.k) * 3);
  state.k += (state.kT - state.k) * (1 - Math.exp(-dt * 1.8));
  if (Math.abs(state.kT - state.k) < 1e-4) state.k = state.kT;
  const rate = 1 - 0.8 * trans; // slow motion while flipping

  if (state.playing) {
    state.clock += dt * rate;
    if (state.d < DEND) state.d = Math.min(DEND, state.d + (dt * rate * HKM) / DUR);
    else if ((state.hold += dt) > 2.6) restart();
  }

  const counts = muons.simulate(state.d, effGamma(), state.beta * C);
  state.flying = counts.flying;
  state.landed = counts.landed;
  if (detectors.update(muons.muons, state.d) > 0 && state.playing) click();
  const decayed = N - counts.flying - counts.landed;
  if (decayed > lastDecayed && state.playing) blip();
  lastDecayed = decayed;

  aimCamera(stage, state.compare ? 0 : state.k, dt);
  stage.controls.update();
  stage.grain.uniforms.t.value = (now * 0.001) % 100;
  stage.bloom.strength = 0.8 + 0.4 * trans;

  const { renderer, composer } = stage;
  if (state.compare) {
    const W = renderer.domElement.clientWidth;
    const H = renderer.domElement.clientHeight;
    const sx = Math.round(W * state.split);
    // Same camera and zoom for both halves, but each half is centred on the shower,
    // so the same muons appear in both and only the frame differs. (The muons' half avoids the tour card.)
    const cam = stage.camera;
    renderer.setScissorTest(true);
    cam.setViewOffset(W, H, W / 2 - sx / 2, 0, W, H);
    frameView.apply(0, true);
    renderer.setScissor(0, 0, sx, H);
    composer.render();
    cam.setViewOffset(W, H, W / 2 - (sx + W - state.occludeRight) / 2, 0, W, H);
    frameView.apply(1, true);
    renderer.setScissor(sx, 0, W - sx, H);
    composer.render();
    cam.clearViewOffset();
    renderer.setScissorTest(false);
  } else if (state.cam === 'seen' && state.k > 0.999) {
    // Pose everything in Earth's frame, then look out through the muon's moving eyes.
    frameView.apply(0);
    const eyeY = yTop(0) - Math.min(state.d, HKM) * U;
    const k = dopplerK(state.gamma);
    seenView.render(stage, eyeY, k);
    seenCaption(k);
  } else {
    frameView.apply(state.k);
    composer.render();
  }

  hud.update(dt, trans);
  syncScrub();
  if (state.diagram) diagram.draw();
  applyParams();
requestAnimationFrame(frame);
}

$<HTMLInputElement>('spd').value = energyToSlider(TEXTBOOK_ENERGY).toFixed(4);
certificate = new Certificate(stage, frameView);
bindInput(view, actions);
$('helpX').addEventListener('click', () => $<HTMLDialogElement>('help').close());

// Run scrubber: drag to any moment of the trip (pauses), and it follows the run while playing.
const scrub = $<HTMLInputElement>('scrub');
let scrubbing = false;
scrub.addEventListener('input', () => {
  scrubbing = true;
  actions.setPlay(false);
  state.d = (Number(scrub.value) / 1000) * DEND;
  state.hold = 0;
});
scrub.addEventListener('change', () => (scrubbing = false));
let lastScrub = -1;
function syncScrub(): void {
  const v = Math.round((state.d / DEND) * 1000);
  if (scrubbing || v === lastScrub) return;
  lastScrub = v;
  scrub.value = String(v);
  const t = Math.min(state.d, HKM) / (state.beta * C);
  scrub.setAttribute('aria-valuetext', `Earth time ${fmtUs(t)}, muon time ${fmtUs(state.rel ? t / state.gamma : t)}; ${state.landed} landed, ${150 - state.flying - state.landed} decayed`);
}

// Double-click (or double-tap) the scene to flip frames.
{
  const el = stage.renderer.domElement;
  let touchFlipAt = -1e9;
  el.addEventListener('dblclick', (e) => {
    e.preventDefault();
    if (performance.now() - touchFlipAt > 600) actions.flip(); // a touch double-tap already flipped
  });
  let lastTap = 0;
  let lastXY = [0, 0];
  el.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch') return;
    const now = performance.now();
    if (now - lastTap < 320 && Math.hypot(e.clientX - lastXY[0], e.clientY - lastXY[1]) < 30) {
      actions.flip();
      touchFlipAt = now;
      lastTap = 0;
    } else lastTap = now;
    lastXY = [e.clientX, e.clientY];
  });
}
addEventListener('resize', measureOcclusion);
$('stInfo').addEventListener('click', (e) => {
  const help = $('stHelp');
  help.hidden = !help.hidden;
  $('st').classList.toggle('help', !help.hidden);
  (e.currentTarget as HTMLElement).setAttribute('aria-expanded', String(!help.hidden));
});

// Click a muon in the 3D view to ring it (and its event on the diagram). Ignore drags.
{
  const el = stage.renderer.domElement;
  const ray = new THREE.Raycaster();
  let down: [number, number] | null = null;
  el.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
  el.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || state.compare) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), stage.camera);
    state.pick = muons.pickAt(ray);
    down = null;
  });
}
actions.setPlay(state.playing);
actions.setSpeed();
const setEnergy = (gev: number) => {
  $<HTMLInputElement>('spd').value = energyToSlider(gev).toFixed(4);
  actions.setSpeed();
};
const setRelativity = (on: boolean) => {
  if (state.rel !== on) actions.toggleRelativity();
};
let board: Board;
const tour = new Tour({
  setFrame: actions.setFrame,
  setCam: actions.setCam,
  setPlay: actions.setPlay,
  replay: actions.replay,
  setEnergy,
  setRelativity,
  energy: () => state.energy,
  openBoard: () => board.open(true),
  openCertificate: () => actions.openCertificate(),
  onStart: () => board?.close(),
});
board = new Board({
  setFudge: actions.setFudge,
  setRelativity,
  setFrame: actions.setFrame,
  setCam: actions.setCam,
  setPlay: actions.setPlay,
  onOpen: () => tour.exit(),
  resumeTour: () => tour.start(4),
});
applyParams();
requestAnimationFrame(frame);
