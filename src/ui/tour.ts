import { $ } from '../dom';
import { TEXTBOOK_ENERGY } from '../physics';
import type { CamMode, Frame } from '../state';
import { measureOcclusion } from './layout';
import { tourSteps, type TourStep } from './tourScript';

/** What the tour needs to drive the scene. */
export interface TourControls {
  setFrame(f: Frame): void;
  setCam(c: CamMode): void;
  setEnergy(gev: number): void;
  setRelativity(on: boolean): void;
  replay(): void;
  setPlay(p: boolean): void;
  energy(): number;
  /** Open the suspects board (leaving the tour). */
  openBoard(): void;
  /** Show the certificate of flatness. */
  openCertificate(): void;
  /** Called when the tour starts, so the board can close. */
  onStart(): void;
}

const HASH = /^#tour(?:-(\d+))?$/;

/** The optional guided proof. The page opens in free play; the tour borrows the controls and gives them back. */
export class Tour {
  private steps: TourStep[] = tourSteps();
  private i = -1;
  private el = {
    stage: $('stage'), card: $('tour'), n: $('tourN'), h: $('tourH'), body: $('tourB'),
    prev: $<HTMLButtonElement>('tourP'), next: $<HTMLButtonElement>('tourF'), dots: $('tourD'), go: $('tourGo'),
  };
  private spotted: Element[] = [];

  constructor(private ctl: TourControls) {
    const { el } = this;
    el.dots.innerHTML = this.steps.map((s, i) => `<button aria-label="Step ${i + 1}: ${s.title}" data-i="${i}"></button>`).join('');
    el.dots.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (b) this.show(Number(b.dataset.i));
    });
    el.go.addEventListener('click', () => this.start());
    $('tourX').addEventListener('click', () => this.exit());
    el.prev.addEventListener('click', () => this.show(this.i - 1));
    el.body.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-act=board]')) {
        this.exit();
        this.ctl.openBoard();
      } else if ((e.target as HTMLElement).closest('[data-act=cert]')) this.ctl.openCertificate();
    });
    el.next.addEventListener('click', () => (this.i === this.steps.length - 1 ? this.finish() : this.show(this.i + 1)));

    addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement;
      if (target.matches('input,textarea') || target.id === 'grip' || target.closest('dialog')) return;
      if (!this.active) {
        if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey) this.start();
        return;
      }
      if (e.key === 'Escape') this.exit();
      else if (e.key === 'ArrowRight') this.show(this.i + 1);
      else if (e.key === 'ArrowLeft') this.show(this.i - 1);
      else return;
      e.preventDefault();
    });

    addEventListener('resize', () => {
      this.measure();
      this.overflowHint();
    });
    el.body.addEventListener('scroll', () => this.overflowHint(), { passive: true });

    const fromHash = () => {
      const m = HASH.exec(location.hash);
      if (!m) return;
      const at = Math.min(this.steps.length - 1, Math.max(0, m[1] ? Number(m[1]) - 1 : 0));
      if (this.active) this.show(at);
      else this.start(at);
    };
    addEventListener('hashchange', fromHash);
    fromHash();
  }

  get active(): boolean {
    return this.i >= 0;
  }

  start(at = 0): void {
    this.ctl.onStart();
    this.el.stage.classList.add('touring');
    this.el.card.hidden = false;
    this.show(at);
    this.el.next.focus({ preventScroll: true });
  }

  show(i: number): void {
    const n = this.steps.length;
    if (i < 0 || i >= n) return;
    this.i = i;
    const step = this.steps[i];
    const { el } = this;

    el.n.textContent = `Step ${i + 1} of ${n}`;
    el.h.textContent = step.title;
    el.body.innerHTML = step.html;
    el.body.scrollTop = 0;
    el.prev.disabled = i === 0;
    el.next.textContent = i === n - 1 ? 'Explore' : 'Next';
    [...el.dots.children].forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
    history.replaceState(null, '', `#tour-${i + 1}`);

    this.applyScene(step);
    this.spot(step.spot ?? []);
    this.measure();
    this.overflowHint();
  }

  /** Fade the bottom of the text while there is more to scroll. */
  private overflowHint(): void {
    const b = this.el.body;
    b.classList.toggle('more', b.scrollHeight - b.scrollTop - b.clientHeight > 4);
  }

  /** Tell the renderer how much of the stage the card covers, so Compare can keep both halves visible. */
  private measure(): void {
    measureOcclusion();
  }

  /** Last step: back to free play at the textbook settings. */
  finish(): void {
    this.exit();
    this.ctl.setRelativity(true);
    this.ctl.setEnergy(TEXTBOOK_ENERGY);
    this.ctl.setFrame(0);
    this.ctl.setCam('wide');
  }

  exit(): void {
    if (!this.active) return;
    this.i = -1;
    this.el.stage.classList.remove('touring');
    this.el.card.hidden = true;
    this.spot([]);
    this.measure();
    history.replaceState(null, '', location.pathname + location.search);
    this.el.go.focus({ preventScroll: true });
  }

  private applyScene({ scene }: TourStep): void {
    const c = this.ctl;
    c.setRelativity(scene.rel);
    let restarted = false;
    if (Math.abs(c.energy() - scene.energy) / scene.energy > 1e-3) {
      c.setEnergy(scene.energy);
      restarted = true;
    }
    c.setFrame(scene.frame);
    c.setCam(scene.cam);
    if (scene.replay && !restarted) c.replay();
    c.setPlay(true);
  }

  private spot(ids: string[]): void {
    for (const e of this.spotted) e.classList.remove('spot');
    this.spotted = ids.map((id) => $(id));
    for (const e of this.spotted) e.classList.add('spot');
  }
}
