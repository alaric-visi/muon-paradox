import { $ } from '../dom';
import { TAU0 } from '../physics';
import type { CamMode, Frame } from '../state';
import { CERN, CHECK_ORDER, evaluate, FRISCH_SMITH, passesAll, sliderToFudge, type CheckId, type Fudge, type Suspect } from '../suspects';
import { fmtNum, fmtUs } from './format';
import { measureOcclusion } from './layout';

export interface BoardControls {
  setFudge(kind: Fudge | null, k: number): void;
  setRelativity(on: boolean): void;
  setFrame(f: Frame): void;
  setCam(c: CamMode): void;
  setPlay(p: boolean): void;
  /** Called when the board opens, so the tour can step aside. */
  onOpen(): void;
  /** Return to the tour at the "something has to give" step. */
  resumeTour(): void;
}

const CLAIM: Record<Suspect, { claim: string; lever: string }> = {
  speed: { claim: 'Maybe the muons are faster than we think, so they spend less time in the air.', lever: 'Speed ×' },
  distance: { claim: 'Maybe the distances are shorter than we think: a thinner atmosphere, a lower mountain.', lever: 'Distances ÷' },
  lifetime: { claim: 'Maybe muons simply live longer than we think.', lever: 'Lifetime ×' },
  relativity: {
    claim: "Einstein: clocks and rulers depend on how you move. There's no knob here. γ is fixed by the measured speed (γ = 10.0 at 0.995c).",
    lever: '',
  },
};

const fs = FRISCH_SMITH;
const fmtM = (km: number) => `${Math.round(km * 1000).toLocaleString('en-GB')} m`;

function checkRows(e: ReturnType<typeof evaluate>): Record<CheckId, [string, string]> {
  return {
    mountain: [`Frisch & Smith (1963): ${fs.bottom} of ${fs.top} muons survive the ${fmtM(fs.drop)} drop`, `This model: ${Math.round(e.survivors)}`],
    speed: ['Muons are measured just under light speed', `This model: ${e.speed < 10 ? e.speed.toFixed(3) : fmtNum(e.speed)}c`],
    height: [`Mount Washington stands ${fmtM(fs.drop)} above Cambridge, MA (surveyed)`, `This model: ${fmtM(e.drop)}`],
    rest: [`Muons at rest live ${fmtUs(TAU0)} (lab measurements)`, `This model: ${fmtUs(e.restLife)}`],
    cern: [`CERN (1977): muons at γ = ${CERN.gamma} live ${CERN.life.toFixed(1)} μs`, `This model: ${fmtUs(e.cernLife)}`],
  };
}

/** "Could it be something else?" One-knob alternatives to relativity, tested against real measurements. */
export class Board {
  private suspect: Suspect = 'speed';
  private k = 1;
  private fromTour = false;
  private el = {
    card: $('board'), body: $('boardB'), tabs: $('susTabs'), claim: $('susClaim'),
    lever: $('susLever'), leverName: $('susLn'), slider: $<HTMLInputElement>('susK'), out: $('susKo'),
    checks: $('susChecks'), verdict: $('susVerdict'), tour: $<HTMLButtonElement>('boardTour'), go: $('boardGo'), stage: $('stage'),
  };

  constructor(private ctl: BoardControls) {
    const { el } = this;
    el.go.addEventListener('click', () => (this.isOpen ? this.close() : this.open()));
    $('boardX').addEventListener('click', () => this.close());
    el.tour.addEventListener('click', () => {
      this.close();
      this.ctl.resumeTour();
    });
    for (const b of el.tabs.children) b.addEventListener('click', () => this.pick((b as HTMLElement).dataset.s as Suspect));
    el.slider.addEventListener('input', () => {
      this.k = sliderToFudge(Number(el.slider.value));
      this.apply(false);
    });
    addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement;
      if (t.matches('input,textarea') || t.closest('dialog')) return;
      if (e.key === 's' || e.key === 'S') this.isOpen ? this.close() : this.open();
      else if (e.key === 'Escape' && this.isOpen) this.close();
    });
  }

  get isOpen(): boolean {
    return !this.el.card.hidden;
  }

  open(fromTour = false): void {
    this.ctl.onOpen();
    this.fromTour = fromTour;
    this.el.tour.hidden = !fromTour;
    this.el.card.hidden = false;
    this.el.stage.classList.add('boarding');
    measureOcclusion();
    this.el.go.setAttribute('aria-expanded', 'true');
    this.ctl.setFrame(0);
    this.ctl.setCam('side');
    this.ctl.setPlay(true);
    this.pick(this.suspect);
    (this.el.tabs.querySelector('[aria-pressed=true]') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.isOpen) return;
    this.el.card.hidden = true;
    this.el.stage.classList.remove('boarding');
    measureOcclusion();
    this.el.go.setAttribute('aria-expanded', 'false');
    this.ctl.setFudge(null, 1);
    this.ctl.setRelativity(true);
    if (!this.fromTour) this.el.go.focus({ preventScroll: true });
  }

  private pick(s: Suspect): void {
    this.suspect = s;
    this.k = 1;
    this.el.slider.value = '0';
    for (const b of this.el.tabs.children) {
      const on = (b as HTMLElement).dataset.s === s;
      b.setAttribute('aria-pressed', String(on));
    }
    this.apply(true);
  }

  /** Push the current suspect into the simulation and redraw the checklist. */
  private apply(changedSuspect: boolean): void {
    const { el } = this;
    const s = this.suspect;
    const rel = s === 'relativity';
    if (changedSuspect) {
      // Relativity first, so the fudge lands on Newton's rules (or is cleared for relativity).
      this.ctl.setFudge(rel ? null : s, this.k);
      this.ctl.setRelativity(rel);
    } else if (!rel) this.ctl.setFudge(s, this.k);

    el.claim.textContent = CLAIM[s].claim;
    el.lever.hidden = rel;
    el.leverName.textContent = CLAIM[s].lever;
    el.out.textContent = `${fmtNum(this.k)}`;

    const e = evaluate(s, this.k);
    const rows = checkRows(e);
    el.checks.innerHTML = CHECK_ORDER.map((id) => {
      const ok = e.pass[id];
      const [title, model] = rows[id];
      return `<li class="${ok ? 'ok' : 'bad'}"><span class="ic" aria-label="${ok ? 'passes' : 'fails'}">${ok ? '✓' : '✗'}</span><span><b>${title}</b><small>${model}</small></span></li>`;
    }).join('');

    el.verdict.className = 'verdict';
    el.verdict.innerHTML = this.verdict(s, e);
    if (passesAll(e)) el.verdict.classList.add('win');
  }

  private verdict(s: Suspect, e: ReturnType<typeof evaluate>): string {
    if (s === 'relativity')
      return '<b>Fits every measurement.</b> In Earth\'s frame the factor of γ comes from time dilation; in the muons\' frame, from length contraction. Same factor, no knob.';
    if (!e.pass.mountain)
      return this.k < 2
        ? "Newton's rules leave the mountain count far too low. Drag the slider until the first line turns green."
        : `Not there yet: this predicts ${Math.round(e.survivors)} of ${fs.top}; Frisch & Smith counted ${fs.bottom}.`;
    const broken = CHECK_ORDER.filter((id) => !e.pass[id]).length;
    const tail: Record<Fudge, string> = {
      speed: `To fit, muons would have to travel at ${fmtNum(e.speed)} times light speed. Every measurement says they don't.`,
      distance: `A factor that shrinks distances, but only for the moving muons and by exactly γ, would be length contraction.`,
      lifetime: `This needs ×${fmtNum(this.k)} here, but CERN's faster muons need ×${CERN.gamma}. A lifetime that grows with speed, by exactly γ, is time dilation.`,
    };
    return `<b>Fits the mountain, but breaks ${broken} other measurement${broken > 1 ? 's' : ''}.</b> ${tail[s as Fudge]}`;
  }
}
