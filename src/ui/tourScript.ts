import { accounts, C, EARTH_D, gammaFromEnergy, HKM, TAU0, TEXTBOOK_ENERGY, type Accounts } from '../physics';
import type { CamMode, Frame } from '../state';
import { fmtBeta, fmtGamma, fmtKm, fmtNum, fmtSpeedGap, fmtUs, oneIn } from './format';

export interface TourStep {
  title: string;
  html: string;
  scene: {
    frame: Frame;
    cam: CamMode;
    /** Muon energy, GeV. */
    energy: number;
    rel: boolean;
    /** Start a fresh run when the step opens. */
    replay?: boolean;
  };
  /** Ids of HUD panels to spotlight. */
  spot?: string[];
}

const TEV = 1000;

/** The tour: a mock-serious proof, with every number computed from the physics module. */
export function tourSteps(): TourStep[] {
  const a: Accounts = accounts(gammaFromEnergy(TEXTBOOK_ENERGY));
  const t: Accounts = accounts(gammaFromEnergy(TEV));
  const g = fmtGamma(a.gamma);
  const beta = fmtBeta(a.beta, 1 - a.beta);
  const width = EARTH_D.toLocaleString('en-GB');
  const newtonSpeed = HKM / (a.lifetimes * TAU0) / C; // speed Newton would need, in units of c

  return [
    {
      title: 'Theorem: the Earth is flat',
      html: `<p>We'll prove it using real measurements and Einstein's special relativity (1905). No tricks: every number on screen is computed from the physics as you watch.</p>
<p>The fine print comes at the end, as fine print does.</p>`,
      scene: { frame: 0, cam: 'wide', energy: TEXTBOOK_ENERGY, rel: true, replay: true },
    },
    {
      title: 'Exhibit A: the muon',
      html: `<p>When cosmic rays hit the top of the atmosphere, about ${HKM} km up, they make <b>muons</b>: heavier cousins of the electron, with 207 times its mass.</p>
<p>A muon at rest lives on average <b>${fmtUs(TAU0)}</b>, then decays into an electron and two neutrinos. These are moving at <b>${beta}</b>, just ${fmtSpeedGap(a.deficitKmS)} short of light speed.</p>`,
      scene: { frame: 0, cam: 'side', energy: TEXTBOOK_ENERGY, rel: true },
      spot: ['titleCard'],
    },
    {
      title: "Lemma 1: they can't reach the ground",
      html: `<p>Relativity is now <b>off</b>. At ${beta}, a muon covers ${fmtKm(a.reachMuon)} per lifetime (speed × ${fmtUs(TAU0)}). The ground is ${HKM} km away: <b>${fmtNum(a.newtonLifetimes)} lifetimes</b>.</p>
<p>The chance of surviving that many is e<sup>−${fmtNum(a.newtonLifetimes)}</sup>, or <b>${oneIn(a.newtonSurvival)}</b>. The ticks on the gauge mark each lifetime of travel.</p>`,
      scene: { frame: 0, cam: 'side', energy: TEXTBOOK_ENERGY, rel: false, replay: true },
      spot: ['inv', 'gauge'],
    },
    {
      title: 'Lemma 2: they do reach the ground',
      html: `<p>About one muon per square centimetre per minute arrives at sea level. Hundreds pass through you every minute.</p>
<p>In 1963 Frisch and Smith counted about 563 an hour at the top of Mount Washington, 1,907 m up. Without relativity, about 27 an hour should have survived the drop to sea level. They counted <b>about 408</b>.</p>
<p>Lemma 1 is wrong. Relativity is back on; this is the view from the ground.</p>`,
      scene: { frame: 0, cam: 'ground', energy: TEXTBOOK_ENERGY, rel: true, replay: true },
      spot: ['counts'],
    },
    {
      title: 'Something has to give',
      html: `<p>Lemma 1 used three numbers and one assumption. Which is wrong?</p>
<ul>
<li><b>The speed?</b> To beat the odds without relativity, muons would need about ${fmtNum(newtonSpeed)}c. Every measurement finds them just under c.</li>
<li><b>The distance?</b> Frisch and Smith counted the same speed-selected muons at the top and the bottom of a mountain, so where they were born doesn't matter.</li>
<li><b>The lifetime?</b> At rest it's ${fmtUs(TAU0)}, measured countless times. At speed it isn't: in CERN's muon storage ring (1977), muons at γ = 29.3 lived 64.4 μs, as relativity predicts, to within 0.2%.</li>
<li><b>The assumption</b> that clocks and rulers agree for everyone, however they move. This is the one that fails.</li>
</ul>
<p><button class="inline" data-act="board">Test them yourself →</button></p>`,
      scene: { frame: 0, cam: 'wide', energy: TEXTBOOK_ENERGY, rel: true },
    },
    {
      title: "Earth's account: slow clocks",
      html: `<p>From the ground, the muons' clocks run slow by <b>γ = ${g}</b>. Their ${fmtUs(TAU0)} lifetime stretches to <b>${fmtUs(a.dilatedLife)}</b>.</p>
<p>The trip takes ${fmtUs(a.earthTrip)} on Earth's clocks: just <b>${fmtNum(a.lifetimes)} lifetimes</b>. So ${oneIn(a.survival)} survive, in line with the detectors.</p>`,
      scene: { frame: 0, cam: 'side', energy: TEXTBOOK_ENERGY, rel: true, replay: true },
      spot: ['clocks', 'inv'],
    },
    {
      title: "The muons' account: a thin atmosphere",
      html: `<p>Now ride with the muons. Their clocks are fine. To them, the Earth is what's moving at ${beta}, so its lengths along the motion shrink by ${g}: the atmosphere is <b>${fmtKm(a.contractedDepth)}</b> deep.</p>
<p>The trip takes ${fmtUs(a.muonTrip)} on their clocks: <b>${fmtNum(a.lifetimes)} lifetimes</b> again.</p>
<p>Earth's clocks run slow in this frame, but the ground clock started ${fmtUs(a.groundClockLead)} ahead (the relativity of simultaneity), so both frames agree on what it reads at landing.</p>`,
      scene: { frame: 1, cam: 'side', energy: TEXTBOOK_ENERGY, rel: true },
      spot: ['gauge', 'clocks'],
    },
    {
      title: 'Same answer, two stories',
      html: `<p>Earth's frame: slow clocks, long trip. The muons' frame: normal clocks, short trip. Both come to <b>${fmtNum(a.lifetimes)} lifetimes</b>, so both predict the same survivors.</p>
<p>The ringed muon meets the same fate in both halves. Time dilation and length contraction are one fact, described from two frames.</p>`,
      scene: { frame: 2, cam: 'side', energy: TEXTBOOK_ENERGY, rel: true, replay: true },
      spot: ['inv'],
    },
    {
      title: 'Q.E.D.',
      html: `<p>In the muons' frame, the whole Earth is squashed along their motion. At ${beta} it is ${width} km wide and <b>${fmtKm(a.earthThickness)}</b> thick.</p>
<p>Cosmic rays also make muons of 1 TeV and more, which reach deep underground detectors. One of those (γ = ${fmtGamma(t.gamma)}) measures the Earth <b>${fmtKm(t.earthThickness)}</b> thick: flatter than a sheet of A4.</p>
<p><b>The Earth is flat.</b> ∎</p>
<p><button class="inline" data-act="cert">Get your certificate →</button></p>`,
      scene: { frame: 1, cam: 'planet', energy: TEV, rel: true, replay: true },
      spot: ['flat'],
    },
    {
      title: 'The fine print',
      html: `<ul>
<li><b>Flat only for the muons.</b> In Earth's frame it's round. Both descriptions are equally valid: relativity has no preferred frame for steady motion.</li>
<li><b>Only along the motion.</b> The muons still measure it ${width} km wide.</li>
<li><b>Measured, not seen.</b> "Flat" means where every part of the Earth is at one instant in the muons' frame. A muon's photograph would still show a round Earth, because light from different parts set off at different times (Terrell–Penrose rotation).</li>
</ul>
<p>So the flat-earthers are right, provided they are muons, moving at nearly light speed, for about ${fmtUs(a.muonTrip)}.</p>`,
      scene: { frame: 0, cam: 'planet', energy: TEXTBOOK_ENERGY, rel: true },
    },
  ];
}
