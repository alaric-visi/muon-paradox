import { HKM, C, TAU0, type Accounts } from '../physics';
import type { Muon } from '../scene/muons';
import { MuonStatus } from '../scene/muons';
import { fitBox, frameAt, fromFrame, groundTimeAt, landing, niceStep, toFrame } from '../spacetime';
import { state } from '../state';
import { fmtKm, fmtUs } from './format';

const COL = {
  ink: '#e9edf6',
  mut: '#8f99b0',
  grid: 'rgba(140,200,255,.08)',
  strip: 'rgba(70,130,255,.14)',
  ground: '#9fb0d0',
  top: 'rgba(159,176,208,.55)',
  mu: '#5ff2ff',
  dec: '#ff8a3d',
  land: '#fff07a',
  light: 'rgba(255,207,154,.55)',
  earthNow: 'rgba(255,255,255,.8)',
  muonNow: '#b48cff',
};
const FONT = '500 11px Inter, system-ui, sans-serif';
const FONT_B = '600 12px Inter, system-ui, sans-serif';

/**
 * A Minkowski diagram of the trip, drawn in the frame the 3D scene is showing.
 * Flipping frames applies a real Lorentz boost (a Galilean shear with relativity off).
 */
export class SpacetimeView {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private acc!: Accounts;

  constructor(
    private canvas: HTMLCanvasElement,
    private muons: () => Muon[],
    private highlight: () => number,
  ) {
    this.ctx = canvas.getContext('2d')!;
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  setAccounts(a: Accounts): void {
    this.acc = a;
  }

  private resize(): void {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  draw(): void {
    const { ctx, w, h } = this;
    if (!this.acc || w < 50 || h < 50) return;
    const a = this.acc;
    const rel = state.rel;
    const beta = a.beta;
    const H = HKM;
    const kv = state.compare ? 0 : state.k;
    const f = frameAt(kv, beta, rel);
    const gMu = rel ? a.gamma : 1;

    // ---- layout: equal scales on both axes, so light always travels at 45° ----
    const pad = { l: 44, r: 10, t: 26, b: 28 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const box = fitBox(f, H, beta);
    const span = Math.max(box.x1 - box.x0, box.t1 - box.t0) * 1.3;
    const cx = (box.x0 + box.x1) / 2;
    const ct = (box.t0 + box.t1) / 2;
    const s = Math.min(pw, ph) / span;
    const ox = pad.l + pw / 2;
    const oy = pad.t + ph / 2;
    const P = (x: number, t: number): [number, number] => [ox + (x - cx) * s, oy - (t - ct) * s];
    const E = (x: number, t: number): [number, number] => P(...toFrame(f, x, t)); // Earth-frame event → screen
    const vx0 = cx - pw / 2 / s, vx1 = cx + pw / 2 / s, vt0 = ct - ph / 2 / s, vt1 = ct + ph / 2 / s;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.l, pad.t, pw, ph);
    ctx.clip();

    // ---- grid of the current frame ----
    const step = niceStep(vx1 - vx0);
    ctx.strokeStyle = COL.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.ceil(vx0 / step) * step; x <= vx1; x += step) {
      const [px] = P(x, 0);
      ctx.moveTo(px, pad.t);
      ctx.lineTo(px, pad.t + ph);
    }
    for (let t = Math.ceil(vt0 / step) * step; t <= vt1; t += step) {
      const [, py] = P(0, t);
      ctx.moveTo(pad.l, py);
      ctx.lineTo(pad.l + pw, py);
    }
    ctx.stroke();

    // ---- the atmosphere: the strip between the ground's and the top's worldlines ----
    const corners = [[vx0, vt0], [vx1, vt0], [vx0, vt1], [vx1, vt1]].map(([x, t]) => fromFrame(f, x, t)[1]);
    const tLo = Math.min(...corners) - H;
    const tHi = Math.max(...corners) + H;
    ctx.fillStyle = COL.strip;
    poly(ctx, [E(0, tLo), E(0, tHi), E(-H, tHi), E(-H, tLo)]);
    ctx.fill();
    line(ctx, E(-H, tLo), E(-H, tHi), COL.ground, 2);
    line(ctx, E(0, tLo), E(0, tHi), COL.top, 1, [4, 4]);

    // ---- light from the birth event ----
    const far = (vt1 - vt0 + vx1 - vx0) * 4;
    line(ctx, P(0, 0), P(far, far), COL.light, 1, [2, 4]);
    line(ctx, P(0, 0), P(-far, far), COL.light, 1, [2, 4]);

    // ---- one muon lifetime after birth, in any frame: t² − x² = (cτ)² ----
    if (rel) {
      const c0 = C * TAU0;
      const pts: [number, number][] = [];
      for (let u = -9; u <= 9; u += 0.02) pts.push(E(c0 * Math.sinh(u), c0 * Math.cosh(u)));
      ctx.strokeStyle = 'rgba(95,242,255,.45)';
      ctx.setLineDash([1, 3]);
      ctx.lineWidth = 1.5;
      polyline(ctx, pts);
      ctx.setLineDash([]);
    }

    // ---- "now at the moment of birth" for each frame, and the ground clock where it lands ----
    const nowLines: { label: string; col: string; tGround: number; dir: [number, number] }[] = [
      { label: 'Earth', col: COL.earthNow, tGround: 0, dir: [1, 0] },
    ];
    if (rel) nowLines.push({ label: 'Muons', col: COL.muonNow, tGround: beta * H, dir: [1, -beta] });
    for (const n of nowLines) {
      line(ctx, E(-3 * H * n.dir[0], -3 * H * n.dir[1]), E(3 * H * n.dir[0], 3 * H * n.dir[1]), n.col, 1.2, [6, 4]);
    }

    // ---- the muons' common worldline, with a tick per lifetime of their own time ----
    const [lx, lt] = landing(H, beta);
    const dNow = Math.min(state.d, H);
    const tNow = dNow / beta;
    line(ctx, P(0, 0), E(-dNow, tNow), COL.mu, 2.5);
    line(ctx, E(-dNow, tNow), E(lx, lt), 'rgba(95,242,255,.45)', 1.5, [3, 3]);
    const tickT = gMu * C * TAU0; // Earth time between muon-clock lifetimes
    ctx.strokeStyle = COL.mu;
    ctx.lineWidth = 2;
    const firstTick = E(-beta * tickT, tickT);
    for (let n = 1; n * tickT < lt && n <= 60; n++) {
      const [px, py] = E(-beta * n * tickT, n * tickT);
      ctx.beginPath();
      ctx.moveTo(px - 5, py);
      ctx.lineTo(px + 5, py);
      ctx.stroke();
    }

    // ---- decays and landings that have happened (frame-independent: they lie on one worldline) ----
    let landed = 0;
    ctx.fillStyle = COL.dec;
    for (const m of this.muons()) {
      if (m.st === MuonStatus.Decayed) {
        const dd = Math.min(m.dDec, H);
        const [px, py] = E(-dd, dd / beta);
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, 7);
        ctx.fill();
      } else if (m.st === MuonStatus.Landed) landed++;
    }
    ctx.globalAlpha = 1;
    const L = E(lx, lt);
    if (landed) ring(ctx, L, 6, COL.land, 2);

    // ---- now: the current moment, as this frame slices it ----
    const nowE = toFrame(f, -dNow, tNow);
    const [, nowY] = P(...nowE);
    line(ctx, [pad.l, nowY], [pad.l + pw, nowY], 'rgba(255,255,255,.22)', 1);
    const tG = groundTimeAt(f, H, nowE[1]);
    const G = E(-H, tG);
    dot(ctx, G, 4, COL.ground);
    dot(ctx, P(...nowE), 4.5, '#fff');

    // ---- highlighted muon ----
    const hm = this.muons()[this.highlight()];
    if (hm) {
      const end = hm.st === MuonStatus.Decayed ? E(-Math.min(hm.dDec, H), Math.min(hm.dDec, H) / beta) : hm.st === MuonStatus.Landed ? L : P(...nowE);
      ring(ctx, end, 9, '#fff', 1.5);
    }

    // ---- birth ----
    dot(ctx, P(0, 0), 4, '#fff');
    ctx.restore();

    // ---- labels (outside the clip so they can sit near edges) ----
    ctx.font = FONT;
    ctx.textBaseline = 'middle';
    // Each frame's "now at birth" meets the ground at a different ground-clock reading.
    for (const n of nowLines) {
      const gp = E(-H, n.tGround);
      if (inside(gp, pad, pw, ph)) {
        ring(ctx, gp, 5, n.col, 1.5);
        label(ctx, `${n.label === 'Earth' ? "Earth's" : "Muons'"} now: ground clock ${n.tGround ? fmtUs(n.tGround / C) : '0 μs'}`, gp[0] + 8, gp[1] + (n.label === 'Earth' ? 9 : -9), n.col, pad, pw);
      }
    }
    label(ctx, 'born', P(0, 0)[0] + 6, P(0, 0)[1] + 13, '#fff', pad, pw);
    if (landed && inside(L, pad, pw, ph)) label(ctx, `${landed} land`, L[0] + 10, L[1] + 12, COL.land, pad, pw);
    if (tickT < lt && inside(firstTick, pad, pw, ph)) label(ctx, '1 lifetime', firstTick[0] + 8, firstTick[1], COL.mu, pad, pw);
    const tauNow = rel ? tNow / gMu : tNow;
    const nowP = P(...nowE);
    label(ctx, `muon clock ${fmtUs(tauNow / C)}`, nowP[0] + 8, nowP[1] - 10, COL.mu, pad, pw);
    label(ctx, `ground clock ${fmtUs(tG / C)}`, G[0] + 8, G[1] + 10, COL.ground, pad, pw);

    // Strip width at this frame's moment of birth: the atmosphere's depth in this frame.
    const g0 = toFrame(f, -H, f.relativistic ? f.b * H : 0);
    const by = P(0, 0)[1] + 26;
    const bx0 = P(...g0)[0];
    const bx1 = P(0, 0)[0];
    if (bx1 - bx0 > 30) {
      line(ctx, [bx0, by], [bx1, by], COL.ink, 1);
      line(ctx, [bx0, by - 4], [bx0, by + 4], COL.ink, 1);
      line(ctx, [bx1, by - 4], [bx1, by + 4], COL.ink, 1);
      ctx.textAlign = 'center';
      ctx.fillStyle = COL.ink;
      ctx.font = FONT_B;
      ctx.fillText(`atmosphere ${fmtKm(-g0[0])}`, (bx0 + bx1) / 2, by + 11);
      ctx.textAlign = 'left';
      ctx.font = FONT;
    }

    // ---- axes ----
    ctx.fillStyle = COL.mut;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let x = Math.ceil(vx0 / step) * step; x <= vx1 + 1e-12; x += step) {
      const [px] = P(x, 0);
      ctx.fillText(Math.abs(x) < step * 1e-6 ? '0' : fmtKm(Math.abs(x)), px, pad.t + ph + 6);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let t = Math.ceil(vt0 / step) * step; t <= vt1 + 1e-12; t += step) {
      const [, py] = P(0, t);
      ctx.fillText(Math.abs(t) < step * 1e-6 ? '0' : fmtUs(t / C), pad.l - 6, py);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = FONT_B;
    ctx.fillStyle = COL.ink;
    const frameName = state.compare || kv < 0.02 ? "Earth's frame" : kv > 0.98 ? "Muons' frame" : 'Changing frame…';
    ctx.fillText(frameName, pad.l, 16);
    ctx.font = FONT;
    ctx.fillStyle = COL.mut;
    ctx.textAlign = 'right';
    ctx.fillText(rel ? `γ = ${f.g < 100 ? f.g.toFixed(2) : Math.round(f.g)} vs Earth` : 'Newton: one shared time', w - pad.r, 16);
    ctx.textAlign = 'left';
  }
}

// ---------- small drawing helpers ----------
type Pt = [number, number];
function line(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, col: string, width: number, dash: number[] = []) {
  ctx.strokeStyle = col;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
  ctx.setLineDash([]);
}
function poly(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
}
function polyline(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.stroke();
}
function dot(ctx: CanvasRenderingContext2D, p: Pt, r: number, col: string) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(p[0], p[1], r, 0, 7);
  ctx.fill();
}
function ring(ctx: CanvasRenderingContext2D, p: Pt, r: number, col: string, width: number) {
  ctx.strokeStyle = col;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(p[0], p[1], r, 0, 7);
  ctx.stroke();
}
function inside(p: Pt, pad: { l: number; t: number }, pw: number, ph: number) {
  return p[0] >= pad.l - 1 && p[0] <= pad.l + pw + 1 && p[1] >= pad.t - 1 && p[1] <= pad.t + ph + 1;
}
/** Text with a dark halo, nudged left if it would run off the right edge. */
function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, col: string, pad: { l: number }, pw: number) {
  const wTxt = ctx.measureText(text).width;
  const xr = Math.min(x, pad.l + pw - wTxt);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(5,10,20,.85)';
  ctx.strokeText(text, xr, y);
  ctx.fillStyle = col;
  ctx.fillText(text, xr, y);
}
