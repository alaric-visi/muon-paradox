import * as THREE from 'three';
import { R } from '../config';
import { $ } from '../dom';
import { accounts, EARTH_D } from '../physics';
import type { FrameView } from '../scene/frameView';
import type { Stage } from '../scene/stage';
import { state } from '../state';
import { fmtBeta, fmtEnergy, fmtGamma, fmtKm } from './format';
import { flatWords } from './hud';

const W = 1600;
const H = 900;

/** Wrap text to a width; returns the y after the last line. */
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number): number {
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      line = word;
      y += lh;
    } else line = test;
  }
  g.fillText(line, x, y);
  return y + lh;
}

/**
 * "Certificate of flatness (valid for muons only)": a beauty shot of the pancake Earth in
 * the muons' frame at the current energy, with the real numbers and the fine print.
 */
export class Certificate {
  private cam = new THREE.PerspectiveCamera(36, 1, 0.2, 4000);
  private url = '';
  private blob: Blob | null = null;

  constructor(
    private stage: Stage,
    private view: FrameView,
  ) {
    $('certDl').addEventListener('click', () => this.download());
    $('certShare').addEventListener('click', () => void this.share());
    $('certX').addEventListener('click', () => $<HTMLDialogElement>('cert').close());
  }

  /** Render the Earth as the muons measure it, from far enough away to see the whole disc. */
  private shoot(): HTMLCanvasElement {
    const { renderer, composer } = this.stage;
    const el = renderer.domElement;
    const rel0 = state.rel;
    const fudge0 = state.fudge;
    state.rel = true; // the certificate is about relativity, even if it's switched off right now
    state.fudge = null;
    this.view.apply(1);
    const s = 1 / state.gamma;
    const centre = -R * s + 1;
    this.cam.aspect = el.width / el.height;
    // Low, about 9° above the disc's edge: a flat disc seen from high up just looks like an oval.
    this.cam.position.set(0, centre, 0).add(new THREE.Vector3(0.42, 0.155, 0.894).normalize().multiplyScalar(235));
    this.cam.lookAt(0, centre + 6, 0);
    this.cam.updateProjectionMatrix();

    const pass = composer.passes[0] as unknown as { camera: THREE.Camera };
    const cam0 = pass.camera;
    pass.camera = this.cam;
    composer.render();
    // Read the pixels in the same task as the render (no preserveDrawingBuffer needed).
    const shot = document.createElement('canvas');
    const side = Math.min(el.width, el.height);
    shot.width = shot.height = side;
    shot.getContext('2d')!.drawImage(el, (el.width - side) / 2, (el.height - side) / 2, side, side, 0, 0, side, side);
    pass.camera = cam0;
    state.rel = rel0;
    state.fudge = fudge0;
    return shot;
  }

  private compose(shot: HTMLCanvasElement): HTMLCanvasElement {
    const a = accounts(state.gamma);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    // Background
    const bg = g.createRadialGradient(420, 450, 50, 700, 450, 1100);
    bg.addColorStop(0, '#0b1730');
    bg.addColorStop(1, '#03050a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // Picture
    g.save();
    g.beginPath();
    g.roundRect(50, 50, 800, 800, 28);
    g.clip();
    g.drawImage(shot, 50, 50, 800, 800);
    g.restore();
    g.strokeStyle = 'rgba(95,242,255,.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(50, 50, 800, 800, 28);
    g.stroke();
    // Border
    g.strokeStyle = 'rgba(255,207,154,.35)';
    g.lineWidth = 3;
    g.strokeRect(14, 14, W - 28, H - 28);

    const x = 910;
    const maxW = W - x - 60;
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#ffcf9a';
    g.font = '600 24px "Space Grotesk", sans-serif';
    g.fillText('C E R T I F I C A T E   O F   F L A T N E S S', x, 110);
    g.fillStyle = '#ffffff';
    g.font = '700 78px "Space Grotesk", sans-serif';
    g.fillText('The Earth is flat.', x, 200);
    g.fillStyle = '#c6cfe2';
    g.font = '400 28px Inter, sans-serif';
    let y = wrap(g, `Measured in the rest frame of a ${fmtEnergy(a.energy)} cosmic-ray muon, moving at ${fmtBeta(a.beta, 1 - a.beta || 1e-16)} (γ = ${fmtGamma(a.gamma)}).`, x, 255, maxW, 40);

    g.fillStyle = '#5ff2ff';
    g.font = '700 110px "Space Grotesk", sans-serif';
    g.fillText(`1 : ${fmtGamma(a.gamma)}`, x, y + 100);
    g.fillStyle = '#8f99b0';
    g.font = '500 22px Inter, sans-serif';
    g.fillText('thickness : width', x + 4, y + 136);
    g.fillStyle = '#ffffff';
    g.font = '600 32px Inter, sans-serif';
    g.fillText(`${EARTH_D.toLocaleString('en-GB')} km wide, ${fmtKm(a.earthThickness)} thick.`, x, y + 196);
    g.fillStyle = '#5ff2ff';
    g.fillText(`${flatWords(a.gamma)}.`, x, y + 240);

    g.fillStyle = '#8f99b0';
    g.font = '400 21px Inter, sans-serif';
    y = wrap(
      g,
      'Valid for muons only. In Earth’s frame the Earth is round, and both descriptions are correct (special relativity, 1905). Flat is what the muon measures, not what it sees: its photograph would still show a round Earth (Penrose–Terrell).',
      x,
      y + 310,
      maxW,
      30,
    );
    g.fillStyle = '#ffcf9a';
    g.font = '600 20px "Space Grotesk", sans-serif';
    g.fillText(`The Earth is flat (if you’re a muon) · ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, x, H - 62);
    return c;
  }

  /** Make the certificate and show it in a dialog. */
  open(): void {
    const card = this.compose(this.shoot());
    const img = $<HTMLImageElement>('certImg');
    img.src = card.toDataURL('image/png');
    img.alt = `Certificate of flatness: in the rest frame of a ${fmtEnergy(state.energy)} muon the Earth is ${fmtKm(EARTH_D / state.gamma)} thick and ${EARTH_D.toLocaleString('en-GB')} km wide. Valid for muons only.`;
    card.toBlob((b) => {
      this.blob = b;
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = b ? URL.createObjectURL(b) : '';
      const file = b ? new File([b], 'flat-earth-certificate.png', { type: 'image/png' }) : null;
      $('certShare').hidden = !(file && navigator.canShare?.({ files: [file] }));
    }, 'image/png');
    const d = $<HTMLDialogElement>('cert');
    if (!d.open) d.showModal();
  }

  private download(): void {
    if (!this.url) return;
    const a = document.createElement('a');
    a.href = this.url;
    a.download = 'flat-earth-certificate.png';
    a.click();
  }

  private async share(): Promise<void> {
    if (!this.blob) return;
    try {
      await navigator.share({
        files: [new File([this.blob], 'flat-earth-certificate.png', { type: 'image/png' })],
        title: 'The Earth is flat (if you’re a muon)',
        text: 'Certified flat, in the rest frame of a cosmic-ray muon. Valid for muons only.',
      });
    } catch {
      // cancelled or unsupported
    }
  }
}
