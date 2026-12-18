import { px, glow, INK, rnd, type Territory, type Ctx } from '../territory';
const pearl = '#fff7d9',
  lilac = '#c6a1ff',
  shade = '#503875',
  stone = '#825fb2';
function star(c: Ctx, x: number, y: number, r: number, lit = true) {
  const color = lit ? lilac : stone;
  for (let d = -r; d <= r; d++) {
    const w = Math.round((1 - Math.abs(d / r)) ** 3 * r);
    px(c, x - w - 1, y + d, 2 * w + 3, 1, INK);
    px(c, x - w, y + d, 2 * w + 1, 1, color);
  }
  if (lit) {
    px(c, x - 1, y - 2, 3, 5, pearl);
    px(c, x - 3, y, 7, 1, pearl);
    glow(c, x, y, r, lilac, 0.72);
  }
}
const astra: Territory = {
  name: 'Astra',
  color: lilac,
  ability: 'Star Lock',
  effect: 'lock',
  damage: 9,
  interval: 0.9,
  description: 'Marks the leader. Each follow-up shot on the same virus deals bonus damage.',
  biome: { ground: ['#403574', '#6854a6', '#a487e1'], cliff: ['#231f4d', '#433676', '#8972c7'], speck: '#ffdf9a' },
  drawTower(c, s) {
    const lit = s.compute > 0;
    for (let k = 0; k < 3; k++) {
      const w = 14 - 3 * k,
        y = -10 - k * 11;
      px(c, -w - 1, y, 2 * w + 2, 13, INK);
      px(c, -w, y + 1, w, 11, stone);
      px(c, 0, y + 1, w, 11, shade);
      px(c, -w - 2, y - 2, 2 * w + 4, 5, INK);
      px(c, -w - 1, y - 1, 2 * w + 2, 2, lit ? lilac : stone);
      for (const side of [-1, 1]) {
        const x = side * (w - 3);
        px(c, x - 2, y + 4, 4, 6, INK);
        if (s.compute >= 2 * k + (side < 0 ? 1 : 2)) px(c, x - 1, y + 5, 2, 4, pearl);
      }
    }
    px(c, -4, -7, 8, 10, INK);
    px(c, -2, -9, 4, 3, INK);
    px(c, -1, -6, 2, 8, lit ? lilac : shade);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const x = side * Math.round(7 + 5 * Math.sin(i / 6)),
          y = -32 - i;
        px(c, x - 2, y, 5, 1, INK);
        px(c, x - 1, y, 3, 1, stone);
      }
      px(c, side * 12 - 1, -44, 3, 4, lit ? '#ffcd70' : shade);
    }
    const cy = -43 + Math.round(Math.sin(s.time * 2) + s.fire * 2);
    star(c, 0, cy, 6, lit);
    for (let k = 0; k < s.compute; k++) {
      const a = s.time * 1.7 + (k * 2 * Math.PI) / s.compute;
      px(c, Math.cos(a) * 15, -32 + Math.sin(a) * 5, 2, 2, pearl);
    }
    if (s.fire) glow(c, 0, cy, 8, pearl, s.fire);
  },
  drawProp(c, s) {
    const h = [18, 8, 3][s.size]!;
    for (let i = -1; i <= 1; i++) {
      const n = Math.max(2, Math.round(h * (1 - Math.abs(i) * 0.45) * (0.6 + 0.4 * rnd(s.seed, i))));
      for (let j = 0; j < n; j++) {
        const x = i * (s.size === 2 ? 2 : 4),
          w = j > n - 3 ? 1 : 2;
        px(c, x - w, -j, w * 2 + 1, 1, INK);
        px(c, x - w + 1, -j, w, 1, lilac);
        px(c, x + 1, -j, w - 1, 1, stone);
      }
      px(c, i * (s.size === 2 ? 2 : 4), -n, 1, 1, pearl);
    }
  },
};
export default astra;
