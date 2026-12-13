const group = (x: number): string => Math.round(x).toLocaleString('en-GB');

export function fmtKm(x: number): string {
  if (x >= 100) return group(x) + ' km';
  if (x >= 10) return x.toFixed(1) + ' km';
  if (x >= 1) return x.toFixed(2) + ' km';
  const m = x * 1000;
  if (m >= 10) return m.toFixed(0) + ' m';
  if (m >= 1) return m.toFixed(1) + ' m';
  return (m * 100).toFixed(m * 100 >= 10 ? 0 : 1) + ' cm';
}

export function fmtUs(t: number): string {
  if (t >= 10) return t.toFixed(1) + ' μs';
  if (t >= 0.1) return t.toFixed(2) + ' μs';
  const ns = t * 1000;
  return ns.toFixed(ns >= 10 ? 1 : 2) + ' ns';
}

/** A general readout with about three significant figures. */
export function fmtNum(x: number): string {
  if (x >= 1000) return group(x);
  if (x >= 100) return x.toFixed(0);
  if (x >= 10) return x.toFixed(1);
  if (x >= 1) return x.toFixed(2);
  return x.toPrecision(2);
}

export const fmtGamma = (g: number): string => (g < 10 ? g.toFixed(2) : g < 100 ? g.toFixed(1) : group(g));

export const fmtEnergy = (gev: number): string =>
  gev >= 1000 ? (gev / 1000).toFixed(2) + ' TeV' : gev >= 100 ? gev.toFixed(0) + ' GeV' : gev >= 10 ? gev.toFixed(1) + ' GeV' : gev.toFixed(2) + ' GeV';

/** β with just enough digits to show where it stops being 9s. */
export function fmtBeta(beta: number, deficit: number): string {
  const nines = Math.floor(-Math.log10(deficit));
  return beta.toFixed(Math.min(12, Math.max(3, nines + 2))) + 'c';
}

export const fmtSpeedGap = (kmS: number): string =>
  kmS >= 1 ? group(kmS) + ' km/s' : kmS * 1000 >= 1 ? (kmS * 1000).toPrecision(2) + ' m/s' : (kmS * 1e5).toPrecision(2) + ' cm/s';

/** A probability as a percentage, or "1 in N" when it is tiny. */
export function oneIn(p: number): string {
  if (p >= 0.01) return (p * 100).toFixed(1) + '%';
  const n = 1 / p;
  return '1 in ' + (n >= 1e9 ? (n / 1e9).toFixed(1) + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' million' : group(n));
}
