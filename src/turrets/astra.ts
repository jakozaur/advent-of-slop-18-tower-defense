import { glow, INK, mix, px, sprite } from '../territory';
import type { Turret } from './types';

const pearl = '#fff7d9', lilac = '#c6a1ff', violet = '#825fb2', shade = '#503875';
const gold = '#ffcd70', steel = '#ee6647', rust = '#a13c45';

const footing = [
  '..#############..',
  '##llllllvvvvvvv##',
  '#llvvvss#sssssss#',
  '#################',
];
const lens = [
  '...###...',
  '...#l#...',
  '..##p##..',
  '###lpl###',
  '#lpppppl#',
  '###lpl###',
  '..##p##..',
  '...#l#...',
  '...###...',
];

const astra: Turret = {
  name: 'Sutro Lock',
  origin: 'San Francisco’s Sutro Tower opens a pair of code brackets around Astra’s star.',
  muzzle: [0, -12],
  draw(c, { tier, side, build, fire, time, active }) {
    const stage = (start: number, duration: number) => Math.min(1, Math.max(0, (build - start) / duration));
    const rise = stage(0, 0.4), extend = stage(0.28, 0.4), open = stage(0.55, 0.32);
    const power = active ? stage(0.77, 0.23) : 0;
    const pulse = Math.sin(time * 3 + side);
    const light = mix(violet, pearl, power);
    const rim = mix(shade, lilac, power);
    const beacon = mix(rust, gold, power * (0.8 + pulse * 0.2));
    const deck = -1 - Math.round(6 * rise);
    const width = 7 + (tier >= 3 ? Math.round(2 * rise) : 0);

    // The tripod lifts the platform, then three striped antennae telescope out.
    for (let i = 0; i < -deck; i++) {
      const dx = 3 + Math.floor(i / 2);
      px(c, -1, deck + i, 3, 1, INK);
      px(c, 0, deck + i, 1, 1, i % 2 ? rim : shade);
      for (const d of [-1, 1]) {
        px(c, d * dx - 2, deck + i, 5, 1, INK);
        px(c, d * dx - 1, deck + i, 2, 1, d < 0 ? steel : rust);
        px(c, d * dx - 1, deck + i, 1, 1, d < 0 ? gold : steel);
      }
    }
    for (const d of [-1, 0, 1]) {
      const center = tier >= 4 ? 13 : 9;
      const height = d === 0 ? center : d === side ? 13 : tier >= 5 ? 11 : 7;
      const h = Math.round(extend * height);
      if (!h) continue;
      const x = d * 6, y = deck - h;
      px(c, x - 1, y, 3, h, INK);
      for (let i = 1; i < h; i++) px(c, x, y + i, 1, 1, i % 4 === 2 ? light : steel);
      if (tier >= 5 && d !== 0) {
        px(c, x - 2, y + 1, 5, 3, INK);
        px(c, x - 1, y + 2, 3, 1, gold);
      }
      px(c, x, y + 1, 1, 1, beacon);
    }
    px(c, -width, deck, 2 * width + 1, 3, INK);
    px(c, 1 - width, deck + 1, 2 * width - 1, 1, tier >= 3 ? steel : violet);
    px(c, 1 - width, deck + 1, width, 1, tier >= 3 ? gold : lilac);
    if (width === 9) {
      for (const d of [-1, 1]) {
        px(c, d * 8 - 1, deck - 1, 3, 5, INK);
        px(c, d * 8, deck, 1, 3, rim);
      }
    }
    sprite(c, footing, { '#': INK, l: lilac, v: violet, s: shade }, -8, -2);
    if (!open) return;

    // Lock brackets slide apart. The final rig joins them into a gold reticle.
    const y = deck - Math.round(5 * open);
    const reach = Math.round(7 * open);
    for (const d of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        const x = d * (reach - Math.abs(i));
        px(c, x - (d < 0 ? 2 : 1), y + i - 1, 4, 3, INK);
      }
      for (let i = -3; i <= 3; i++) {
        const x = d * (reach - Math.abs(i));
        px(c, x + d, y + i, 1, 1, tier >= 5 ? rust : shade);
        px(c, x, y + i, 1, 1, tier >= 5 ? gold : lilac);
      }
    }
    if (tier === 6) {
      for (const d of [-1, 1]) {
        px(c, -4, y + d * 4 - (d < 0 ? 1 : 0), 9, 2, INK);
        px(c, -4, y + d * 4, 9, 1, gold);
        px(c, -2, y + d * 5, 5, 1, beacon);
      }
    }
    if (open < 0.5) return;
    sprite(c, lens, { '#': INK, l: rim, p: light }, -4, y - 4);
    if (power) glow(c, 0, y, 4, lilac, power * (0.45 + pulse * 0.2));
    if (active && fire && build === 1) {
      const r = Math.round(fire * 7);
      px(c, -r, y, 2 * r + 1, 1, pearl);
      px(c, 0, y - r, 1, 2 * r + 1, pearl);
      glow(c, 0, y, 8, pearl, fire);
    }
  },
};
export default astra;
