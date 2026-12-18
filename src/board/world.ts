// The only road. The center line and its sector boundaries never rotate.
export const W = 728,
  H = 396;
export const start = { x: 39, y: 198 },
  finish = { x: 689, y: 198 };
export const stops = [0, 3, 6, 7, 4, 1, 2, 5, 8].map((n) => ({
  x: 174 + (n % 3) * 190,
  y: 72 + Math.floor(n / 3) * 126,
}));
export const route = [start, { x: 88, y: 72 }, ...stops, { x: 640, y: 324 }, finish];
const lengths = [0];
for (let i = 1; i < route.length; i++) {
  const a = route[i - 1]!,
    b = route[i]!;
  lengths.push(lengths[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
}
const total = lengths.at(-1)!;
export const boundaries = [0, ...stops.slice(1).map((_, i) => (lengths[i + 2]! + lengths[i + 3]!) / 2 / total), 1];
export function sector(d: number) {
  for (let i = 1; i < boundaries.length; i++) if (d < boundaries[i]!) return i - 1;
  return stops.length - 1;
}
export function at(distance: number) {
  const s = Math.max(0, Math.min(1, distance)) * total;
  let j = 1;
  while (j < route.length - 1 && lengths[j]! < s) j++;
  const a = route[j - 1]!,
    b = route[j]!,
    len = lengths[j]! - lengths[j - 1]!,
    t = (s - lengths[j - 1]!) / len;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len };
}
// Wave 1, in the order that viruses reach each defense.
const initial = [0, 3, 6, 5, 8, 1, 2, 4, 7];
export function orderFor(wave: number) {
  return initial.map((_, j) => initial[(j + initial.length - (wave % initial.length)) % initial.length]!);
}
