import * as THREE from 'three';

/** A soft white radial sprite from [offset, alpha] stops. */
export function radialTexture(stops: [number, number][]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [o, a] of stops) r.addColorStop(o, `rgba(255,255,255,${a})`);
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export const GLOW = radialTexture([
  [0, 1],
  [0.15, 0.95],
  [0.4, 0.25],
  [1, 0],
]);

/** A thin glowing ring, used to tag one muon. */
export const RING = radialTexture([
  [0, 0],
  [0.6, 0],
  [0.74, 1],
  [0.82, 0.3],
  [1, 0],
]);

const redrawers: (() => void)[] = [];
/** Redraw every label (e.g. once the web fonts have loaded). */
export const redrawAllLabels = (): void => redrawers.forEach((r) => r());

/** A text sprite whose canvas is redrawn only when the text changes. */
export function textSprite(color: string, width = 512, height = 80, font = '600 38px "Space Grotesk",Inter,sans-serif') {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  let current = '';
  const draw = () => {
      const text = current;
      const g = canvas.getContext('2d')!;
      g.clearRect(0, 0, width, height);
      g.font = font;
      g.fillStyle = color;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = 'rgba(0,0,0,.8)';
      g.shadowBlur = 8;
      g.fillText(text, width / 2, height / 2);
      tex.needsUpdate = true;
  };
  redrawers.push(draw);
  return {
    sprite,
    set(text: string) {
      if (text === current) return;
      current = text;
      draw();
    },
  };
}
