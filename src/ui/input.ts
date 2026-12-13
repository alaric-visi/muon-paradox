import { $ } from '../dom';
import { state, type CamMode, type Frame } from '../state';
import type { Fudge } from '../suspects';

export interface Actions {
  setFrame(f: Frame): void;
  setCam(c: CamMode): void;
  setPlay(p: boolean): void;
  setSpeed(): void;
  replay(): void;
  toggleRelativity(): void;
  toggleMaths(): void;
  toggleDiagram(): void;
  toggleClean(): void;
  flip(): void;
  openHelp(): void;
  openCertificate(): void;
  /** Test an alternative to relativity (null to stop). */
  setFudge(kind: Fudge | null, k: number): void;
  toggleSound(): void;
}

const CAMS: CamMode[] = ['wide', 'side', 'rider', 'ground', 'seen'];

export function bindInput(view: HTMLElement, act: Actions): void {
  $('play').addEventListener('click', () => act.setPlay(!state.playing));
  $('again').addEventListener('click', act.replay);
  $('rel').addEventListener('click', act.toggleRelativity);
  $('mth').addEventListener('click', act.toggleMaths);
  $('stGo').addEventListener('click', act.toggleDiagram);
  $('stX').addEventListener('click', act.toggleDiagram);
  $('helpGo').addEventListener('click', act.openHelp);
  $('certGo').addEventListener('click', act.openCertificate);
  $('snd').addEventListener('click', act.toggleSound);
  $('spd').addEventListener('input', act.setSpeed);
  for (const b of $('frames').children) b.addEventListener('click', () => act.setFrame(Number((b as HTMLElement).dataset.f) as Frame));
  for (const b of $('cams').children) b.addEventListener('click', () => act.setCam((b as HTMLElement).dataset.c as CamMode));

  // Compare divider
  const grip = $('grip');
  const split = $('split');
  const place = () => (split.style.left = state.split * 100 + '%');
  const clampSplit = (x: number) => Math.min(0.92, Math.max(0.08, x));
  const move = (e: PointerEvent) => {
    const r = view.getBoundingClientRect();
    state.split = clampSplit((e.clientX - r.left) / r.width);
    place();
  };
  grip.addEventListener('pointerdown', (e) => {
    grip.setPointerCapture(e.pointerId);
    grip.addEventListener('pointermove', move);
  });
  grip.addEventListener('pointerup', (e) => {
    grip.releasePointerCapture(e.pointerId);
    grip.removeEventListener('pointermove', move);
  });
  grip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      state.split = clampSplit(state.split + (e.key === 'ArrowLeft' ? -0.04 : 0.04));
      place();
    }
  });
  place();

  addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement;
    if (target.matches('input,textarea') || target.closest('dialog')) return;
    const current: Frame = state.compare ? 2 : state.kT;
    if (e.key === 'f' || e.key === 'F') act.setFrame(current === 1 ? 0 : 1);
    else if (e.key === 'c' || e.key === 'C') act.setFrame(current === 2 ? 0 : 2);
    else if (e.key === 'm' || e.key === 'M') act.toggleMaths();
    else if ((e.key === 'd' || e.key === 'D') && !e.metaKey && !e.ctrlKey) act.toggleDiagram();
    else if ((e.key === 'h' || e.key === 'H') && !e.metaKey && !e.ctrlKey) act.toggleClean();
    else if (e.key === '?') act.openHelp();
    else if ((e.key === 'g' || e.key === 'G') && !e.metaKey && !e.ctrlKey) act.openCertificate();
    else if (e.key >= '1' && e.key <= '5') act.setCam(CAMS[Number(e.key) - 1]);
    else if (e.key === ' ' && target === document.body) {
      e.preventDefault();
      act.setPlay(!state.playing);
    }
  });
}
