// Cold steel to ember to glowing amber: the colour metal goes as it heats.
// The low end sits just above the panel surface so zero reads as "quiet",
// not "missing"; passing through ember keeps mid values warm instead of the
// muddy brown a straight navy-to-amber blend gives.

type Rgb = [number, number, number];
const STOPS: [number, Rgb][] = [
  [0, [22, 35, 66]], // #162342 cold steel
  [0.5, [176, 78, 38]], // #b04e26 ember
  [1, [255, 204, 102]], // #ffcc66 bright amber
];

export function heatColor(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  // Ease slightly so low values still pick up some warmth.
  const eased = Math.pow(clamped, 0.8);
  let i = 0;
  while (i < STOPS.length - 2 && eased > STOPS[i + 1][0]) i++;
  const [t0, c0] = STOPS[i];
  const [t1, c1] = STOPS[i + 1];
  const local = (eased - t0) / (t1 - t0);
  const rgb = c0.map((lo, k) => Math.round(lo + (c1[k] - lo) * local));
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

// Readable text colour for a given heat level.
export function heatTextColor(t: number): string {
  return t > 0.66 ? '#0a1222' : 'rgba(255,255,255,0.94)';
}
