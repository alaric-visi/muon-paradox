import { N } from '../config';
import { $ } from '../dom';
import { C, EARTH_D, groundClockInMuonFrame, HKM, MUON_MC2, TAU0, type Accounts } from '../physics';
import { effGamma, fudgeK, reduceMotion, sceneScale, state, tripSpeedup, type Frame } from '../state';
import { fmtBeta, fmtEnergy, fmtGamma, fmtKm, fmtNum, fmtSpeedGap, fmtUs, oneIn } from './format';

const SUSPECT_NAME = { speed: 'faster muons', distance: 'shorter distances', lifetime: 'longer-lived muons' } as const;

const FRAME_TEXT: Record<Frame, [string, string]> = {
  0: ["Earth's frame", "The atmosphere is its full 15 km deep. The muons' clocks run slow by γ, so they live long enough to reach the ground."],
  1: ["The muons' frame", 'The muons are at rest and the Earth rushes up. Along the motion everything shrinks by γ: the atmosphere is thin and the planet is a pancake.'],
  2: ['Both frames at once', "Left of the divider, Earth's frame. Right of it, the muons'. Same muons, same decays, same survivors. One muon is ringed in both."],
};

/** Everyday objects with a known width : thickness ratio, flattest first. */
const FLAT_THINGS: [number, string][] = [
  [2100, 'Flatter than a sheet of A4'],
  [100, 'Flatter than a CD'],
  [20, 'Flatter than a pancake'],
  [12, 'Flatter than a 1p coin'],
  [2, 'Flatter than a burger bun'],
  [1.02, 'Squashed'],
];
export const flatWords = (ratio: number): string => FLAT_THINGS.find(([r]) => ratio >= r)?.[1] ?? 'Round';

function clockFace(col: string, ringOpacity: number, fill: string, handId: string, handCol: string): string {
  const ticks = Array.from(
    { length: 12 },
    (_, i) => `<line y1="-21" y2="${i % 3 ? -19 : -17}" stroke="${col}" stroke-opacity=".55" transform="rotate(${i * 30})"/>`,
  ).join('');
  return `<circle r="23" fill="${fill}" stroke="${col}" stroke-opacity="${ringOpacity}"/>${ticks}<line id="${handId}" y2="-17" stroke="${handCol}" stroke-width="2.4" stroke-linecap="round"/><circle r="2.5" fill="${handCol}"/>`;
}

/** One "a ÷ b" line with captions under each term. */
const eqRow = (frame: string | null, a: string, aCap: string, b: string, bCap: string, bClass = '') =>
  `<div class="eq">${frame ? `<span class="fr">${frame}</span>` : ''}<span class="v">${a}</span><span class="op">÷</span><span class="v ${bClass}">${b}</span><span class="l">${aCap}</span><span></span><span class="l">${bCap}</span></div>`;

/** All DOM readouts: title card, invariant, gauge, flatness, clocks, counters, hero and the accounts below the stage. */
export class Hud {
  private el = {
    stage: $('stage'), fT: $('fT'), fS: $('fS'), gv: $('gv'), bv: $('bv'), bo: $('bo'), dv: $('dv'),
    inv: $('inv'), invN: $('invN'), invEq: $('invEq'), invTag: $('invTag'),
    tE: $('tE'), tM: $('tM'), cEl: $('cEl'), tEs: $('tEs'), tMs: $('tMs'),
    nF: $('nF'), nD: $('nD'), nL: $('nL'), nX: $('nX'), nV: $('nV'),
    gD: $('gD'), gA: $('gA'), gM: $('gM'), gT: $('gT'), gR: $('gR'), gauge: $('gauge'),
    flat: $('flat'), fE: $<SVGEllipseElement>('fE'), fR: $('fR'), fD: $('fD'), fC: $('fC'),
    hero: $('hero'), heroN: $('heroN'), heroS: $('heroS'),
    split: $('split'), frames: $('frames'), cams: $('cams'),
    mxG: $('mxG'), mxI: $('mxI'), mxA: $('mxA'), mxF: $('mxF'), mxE: $('mxE'), mxM: $('mxM'),
    sT: $('sT'), sL: $('sL'), sN: $('sN'), sR: $('sR'), mD: $('mD'), mT: $('mT'), mN: $('mN'), mR: $('mR'),
    nR: $('nR'), nN: $('nN'), bR: $('bR'), bN: $('bN'),
  };
  private hE: SVGElement;
  private hM: SVGElement;
  private acc!: Accounts;
  private shownFrame: Frame = 0;
  private lastFlat = '';

  constructor() {
    $('dE').innerHTML = clockFace('#9fb0d0', 0.35, 'rgba(255,255,255,.04)', 'hE', '#fff');
    $('dM').innerHTML = clockFace('#5ff2ff', 0.5, 'rgba(95,242,255,.06)', 'hM', '#5ff2ff');
    this.hE = $<SVGElement>('hE');
    this.hM = $<SVGElement>('hM');
  }

  showFrame(f: Frame): void {
    const { el } = this;
    this.shownFrame = f;
    el.split.style.display = f === 2 ? 'block' : 'none';
    for (const b of el.frames.children) b.setAttribute('aria-pressed', String(Number((b as HTMLElement).dataset.f) === f));
    el.fT.style.opacity = el.fS.style.opacity = '0';
    setTimeout(
      () => {
        el.fT.textContent = FRAME_TEXT[f][0];
        el.fS.textContent = FRAME_TEXT[f][1];
        el.fT.style.opacity = el.fS.style.opacity = '1';
      },
      reduceMotion ? 0 : 250,
    );
    el.gauge.style.opacity = el.flat.style.opacity = f === 2 ? '.3' : '1';
    this.refresh(true);
  }

  showCamera(): void {
    for (const b of this.el.cams.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.c === state.cam));
  }

  showMaths(): void {
    this.el.stage.classList.toggle('maths', state.maths);
  }

  /** New energy or relativity setting. */
  setAccounts(a: Accounts): void {
    this.acc = a;
    const { el } = this;
    const g = fmtGamma(a.gamma);
    const beta = fmtBeta(a.beta, 1 - a.beta || 1e-16);
    el.bv.textContent = beta;
    el.bo.textContent = fmtEnergy(a.energy);
    el.gv.textContent = g;
    el.dv.textContent = `${fmtEnergy(a.energy)} · ${fmtSpeedGap(a.deficitKmS)} slower than light`;
    el.mxG.innerHTML = `γ = E ÷ mc²<br>&nbsp;&nbsp;= ${fmtEnergy(a.energy)} ÷ ${(MUON_MC2 * 1000).toFixed(1)} MeV = ${g}<br>v = c·√(1 − 1/γ²) = ${beta}`;

    el.sT.textContent = fmtUs(a.earthTrip);
    el.sL.textContent = fmtUs(a.dilatedLife);
    el.sN.textContent = el.mN.textContent = fmtNum(a.lifetimes);
    el.sR.textContent = el.mR.textContent = oneIn(a.survival);
    el.mD.textContent = fmtKm(a.contractedDepth);
    el.mT.textContent = fmtUs(a.muonTrip);
    el.nR.textContent = oneIn(a.newtonSurvival);
    el.nN.textContent = fmtNum(a.newtonLifetimes);
    el.bR.style.width = a.survival * 100 + '%';
    el.bN.style.width = a.newtonSurvival * 100 + '%';

    // One gauge tick per lifetime, measured down from the top of the atmosphere.
    const reach = state.rel ? a.reachEarth : a.reachMuon * fudgeK();
    const n = Math.min(60, Math.floor(HKM / reach));
    el.gT.innerHTML = Array.from({ length: n }, (_, i) => `<i style="top:${(((i + 1) * reach) / HKM) * 100}%"></i>`).join('');

    const p = this.modelSurvival();
    el.nX.textContent = p < 1e-4 ? 'Expected ≈ 0' : `Expected ${(N * p).toFixed(1)} ± ${Math.sqrt(N * p * (1 - p)).toFixed(1)}`;
    this.refresh(false);
  }

  /** Text that depends on frame and relativity but not on time. */
  private refresh(animate: boolean): void {
    if (!this.acc) return;
    const a = this.acc;
    const { el } = this;
    const f = this.shownFrame;
    const rel = state.rel;
    const g = fmtGamma(a.gamma);

    // Invariant card: the number stays put while its ingredients swap.
    el.inv.classList.toggle('newton', !rel);
    el.invN.textContent = fmtNum(rel ? a.lifetimes : a.newtonLifetimes / fudgeK());
    const earthEq = (label: string | null) =>
      rel ? eqRow(label, fmtUs(a.earthTrip), 'trip, on Earth clocks', fmtUs(a.dilatedLife), 'lifetime, slowed by γ', 'm') : eqRow(label, fmtUs(a.earthTrip), 'trip', fmtUs(TAU0), 'lifetime τ', 'm');
    const muonEq = (label: string | null) =>
      rel ? eqRow(label, fmtUs(a.muonTrip), 'trip, on muon clock', fmtUs(TAU0), 'lifetime τ', 'm') : eqRow(label, fmtUs(a.earthTrip), 'trip', fmtUs(TAU0), 'lifetime τ', 'm');
    const fudge = !rel ? state.fudge : null;
    const k = fudgeK();
    const kTxt = `×${fmtNum(k)}`;
    const fudgeEq = () =>
      fudge?.kind === 'lifetime'
        ? eqRow(null, fmtUs(a.earthTrip), 'trip', fmtUs(TAU0 * k), `lifetime ${kTxt}`, 'm')
        : eqRow(null, fmtUs(a.earthTrip / k), fudge?.kind === 'speed' ? `trip, at ${kTxt} the speed` : `trip, distances ÷${fmtNum(k)}`, fmtUs(TAU0), 'lifetime τ', 'm');
    const html = fudge ? fudgeEq() : f === 2 ? earthEq("Earth's frame") + muonEq("Muons' frame") : f === 1 ? muonEq(null) : earthEq(null);
    if (html !== el.invEq.innerHTML) {
      if (animate && !reduceMotion) {
        el.invEq.firstElementChild?.classList.add('fade');
        setTimeout(() => (el.invEq.innerHTML = html), 250);
      } else el.invEq.innerHTML = html;
    }
    el.invTag.textContent = fudge
      ? `Suspect: ${SUSPECT_NAME[fudge.kind]} (relativity off)`
      : rel
        ? f === 2
          ? 'Same number in both frames'
          : 'Same number in both frames: flip and check'
        : "Newton's version: both frames agree, and both are wrong";
    const lt = rel ? a.lifetimes : a.newtonLifetimes / k;
    el.mxI.innerHTML = `Survival = e<sup>−${fmtNum(lt)}</sup> = ${oneIn(Math.exp(-lt))}`;

    // Clocks: in each frame it is the other party's clock that runs slow.
    const muonView = f === 1 && rel;
    el.cEl.textContent = f === 1 ? 'Earth clock (at the ground)' : 'Earth clock';
    el.tEs.textContent = muonView ? `slow, ÷ ${g} · started ${fmtUs(a.groundClockLead)} ahead` : 'normal speed';
    el.tMs.textContent = rel && f !== 1 ? `slow, ÷ ${g}` : 'normal speed';
    el.mxE.innerHTML = muonView ? `t = βH/c + τ ÷ γ<br>βH/c = ${fmtUs(a.groundClockLead)}<br>(relativity of simultaneity)` : '';
    el.mxM.innerHTML = rel ? (f === 1 ? 'τ, the muons’ own time' : 'τ = t ÷ γ') : '';

    // Gauge and flatness formulas.
    el.mxA.innerHTML = !rel
      ? `1 lifetime: βcτ = ${fmtKm(a.reachMuon)}`
      : f === 1
        ? `15 km ÷ γ = ${fmtKm(a.contractedDepth)}<br>1 lifetime: βcτ = ${fmtKm(a.reachMuon)}`
        : `1 lifetime: γβcτ = ${fmtKm(a.reachEarth)}`;
    el.mxF.innerHTML = rel && f === 1 ? `${EARTH_D.toLocaleString('en-GB')} km ÷ γ = ${fmtKm(a.earthThickness)}` : '';
  }

  /** Per-frame readouts. trans is how far a frame flip still has to go (0 when settled). */
  update(dt: number, trans: number): void {
    const { el } = this;
    const a = this.acc;
    const ge = effGamma();
    const kk = state.compare ? 0 : state.k;
    const s = sceneScale(kk);
    const v = a.beta * C * tripSpeedup();
    const t = Math.min(state.d, HKM) / v;
    const tau = state.rel ? t / ge : t;
    const left = Math.max(0, HKM - state.d);

    // In the muons' frame, Earth's ground clock started ahead and runs slow.
    const tGround = state.rel ? groundClockInMuonFrame(a, tau) : t;
    const tEarth = t + (tGround - t) * kk;
    this.hE.setAttribute('transform', `rotate(${((tEarth / TAU0) * 360) % 360})`);
    this.hM.setAttribute('transform', `rotate(${((tau / TAU0) * 360) % 360})`);
    el.tE.textContent = fmtUs(tEarth);
    el.tM.textContent = fmtUs(tau);

    el.nF.textContent = String(state.flying);
    el.nD.textContent = String(N - state.flying - state.landed);
    el.nL.textContent = String(state.landed);
    this.verdict();

    const reach = (state.rel ? a.reachEarth : a.reachMuon * fudgeK()) * s;
    el.gD.textContent = fmtKm(HKM * s);
    el.gA.style.height = s * 100 + '%';
    el.gM.style.bottom = ((s * left) / HKM) * 100 + '%';
    el.gR.textContent = `1 muon lifetime: ${fmtKm(reach)}`;

    // Flatness meter (Earth's frame value while comparing).
    const ratio = 1 / s;
    const flatKey = ratio.toPrecision(4);
    if (flatKey !== this.lastFlat) {
      this.lastFlat = flatKey;
      el.fE.setAttribute('ry', String(Math.max(0.6, 30 * s)));
      el.fR.textContent = `1 : ${fmtGamma(ratio)}`;
      el.fD.textContent = `${EARTH_D.toLocaleString('en-GB')} km wide, ${fmtKm(EARTH_D * s)} thick`;
      el.fC.textContent = flatWords(ratio);
    }

    // Hero number: shows the in-between value while flipping, then holds the exact γ.
    if (state.heroT > 0) {
      const settled = trans < 0.02;
      const target = state.kT ? ge : 1;
      el.heroN.textContent = '÷ ' + fmtGamma(settled ? target : 1 / s);
      el.heroS.textContent = !state.rel ? 'Relativity off: nothing shrinks' : state.kT ? 'Lengths along the motion shrink' : 'Back to full length';
      if (settled) state.heroT -= dt / 2.2;
      el.hero.style.opacity = String(state.compare || state.cam === 'planet' ? 0 : Math.min(1, state.heroT * 4));
    }
  }

  /** Survival fraction in the 15 km scene under the current rules. */
  private modelSurvival(): number {
    const a = this.acc;
    return state.rel ? a.survival : Math.exp(-a.newtonLifetimes / fudgeK());
  }

  private lastVerdict = '';
  private verdict(): void {
    let text = '';
    let warn = false;
    if (state.flying === 0) {
      const p = this.modelSurvival();
      const mean = N * p;
      const sd = Math.sqrt(N * p * (1 - p));
      if (!state.rel && state.fudge) {
        text = `${state.landed} of ${N} arrived under this suspect's rules. Check the board to see what else it breaks.`;
      } else if (!state.rel) {
        text = `${state.landed} of ${N} arrived, as Newton predicts. Real detectors count far more.`;
        warn = true;
      } else {
        const z = sd > 0 ? Math.abs(state.landed - mean) / sd : 0;
        text = `${state.landed} of ${N} arrived: ${z <= 1 ? 'within 1σ' : z <= 2 ? 'within 2σ' : `${z.toFixed(1)}σ off, an unlucky run`} of the prediction.`;
        warn = z > 2;
      }
    }
    const key = text + warn;
    if (key !== this.lastVerdict) {
      this.lastVerdict = key;
      this.el.nV.textContent = text;
      this.el.nV.classList.toggle('warn', warn);
    }
  }
}
