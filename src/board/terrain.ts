import { rnd, mix, px, type Ctx, type Territory } from '../territory';
import { socket } from '../turrets';
import { W, H, route } from './world';
import { disc, ring } from './actors';

export function layer(w: number, h: number, paint: (c: Ctx) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  paint(c);
  return canvas;
}
export function ocean() {
  return layer(W, H, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#08132b');
    sky.addColorStop(0.52, '#103249');
    sky.addColorStop(1, '#08142b');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    for (let n = 0; n < 6400; n++) {
      const x = rnd(n) * W,
        y = rnd(n, 34) * H;
      px(c, x, y, 1 + rnd(n, 9) ** 3 * 10, 1, rnd(n, 5) > 0.5 ? '#5eaacf21' : '#05082031');
    }
    for (let n = 0; n < 80; n++) {
      const x = rnd(n, 40) * W,
        y = rnd(n, 15) * H,
        r = 2 + rnd(n, 4) * 9;
      ring(c, x, y, r + 3, r * 0.4 + 1, '#276682', 4);
      disc(c, x, y, r, r * 0.44, '#09162d');
      disc(c, x - 1, y - 2, r * 0.8, r * 0.37, '#1b3852');
      px(c, x - r / 2, y - r * 0.4, Math.ceil(r * 0.4), 1, '#41738a');
    }
  });
}
export function island(m: Territory, i: number) {
  const { ground, cliff, speck } = m.biome;
  // Irregular terraces with a sunlit lip, cliff strata and foaming shoreline.
  const span = (y: number) =>
    Math.round(75 - 1.6 * Math.max(0, Math.abs(y) - 24) + 1.5 * Math.sin(0.28 * y + i) + Math.sin(y * 1.17));
  const groundTile = layer(180, 126, (c) => {
    c.translate(90, 65);
    for (let y = -42; y <= 41; y++) {
      const w = span(y);
      px(c, -w - 5, y + 9, w * 2 + 10, 5, '#15506a');
      px(c, -w - 3, y + 10, w * 2 + 6, 3, '#4493a5');
      px(c, -w - 1, y + 9, w * 2 + 2, 3, '#13223c');
    }
    for (let y = -42; y <= 41; y++) {
      const w = span(y);
      px(c, -w, y + 9, 2 * w, 1, cliff[0]);
      for (let x = -w; x < w; x++) {
        const lit = rnd(Math.floor((x + Math.sin(y * 0.6)) / 5), i);
        if (lit > 0.32) px(c, x, y + 9, 1, 1, lit > 0.82 ? cliff[2] : cliff[1]);
      }
      px(c, -w, y + 2, 2 * w, 1, cliff[0]);
    }
    for (let y = -42; y <= 41; y++) {
      const w = span(y);
      px(c, -w, y, 2 * w, 1, ground[1]);
      for (let x = -w; x < w; x++) {
        const noise =
          Math.sin(x * 0.14 + i) + Math.sin(x * 0.06 + y * 0.17) + rnd(Math.floor(x / 4), Math.floor(y / 3)) * 0.75;
        if (noise > 1.8 || noise < -0.6) px(c, x, y, 1, 1, noise > 0 ? ground[2] : ground[0]);
      }
      px(c, -w, y, 2, 1, ground[2]);
      px(c, w - 2, y, 2, 1, ground[0]);
    }
    for (let n = 0; n < 230; n++) {
      const y = Math.round(rnd(n, 4) * 78) - 39,
        x = rnd(n, 9) * (span(y) - 4) * 2 - span(y) + 4;
      px(c, x, y, 1 + rnd(n) * 2, 1, n % 9 === 0 ? speck : ground[n % 3]!);
    }
  });
  // Keep the landscape stable as towers move. Clear only the scenery that
  // would otherwise show through the footprint of a newly built turret.
  const tiles = new Map<number, HTMLCanvasElement>();
  return (level: number) => {
    const cached = tiles.get(level);
    if (cached) return cached;
    const occupied = (x: number, y: number) => {
      for (let gun = 1; gun < level; gun++) {
        for (const side of [-1, 1] as const) {
          const [tx, ty] = socket(gun, side);
          if (Math.abs(x - tx) < 13 && y >= ty - 20 && y <= ty + 5) return true;
        }
      }
      return false;
    };
    const tile = layer(180, 126, (c) => {
      c.drawImage(groundTile, 0, 0);
      c.translate(90, 65);
      for (let n = 0; n < 28; n++) {
        const side = n % 2 === 0 ? -1 : 1,
          y = 12 + rnd(n, i + 2) * 22,
          x = side * (15 + rnd(n, i + 5) * (span(y) - 21));
        if ((y > 21 && Math.abs(x) > 46) || occupied(x, y)) continue;
        c.save();
        c.translate(Math.round(x), Math.round(y));
        m.drawProp(c, { size: n % 5 ? 2 : 1, seed: rnd(i * 58 + n), time: 0.7 });
        c.restore();
      }
      for (const [x, y, size] of [
        [-60, -15, 0],
        [-46, -24, 1],
        [57, -13, 0],
        [64, -14, 1],
        [44, 29, 1],
        [-44, 26, 1],
        [-56, 18, 1],
        [17, -27, 1],
      ] as const) {
        if (occupied(x, y)) continue;
        c.save();
        c.translate(x, y);
        m.drawProp(c, { size, seed: rnd(x, y + i), time: i });
        c.restore();
      }
      disc(c, -31, -10, 20, 8, cliff[0]);
      disc(c, -31, -12, 20, 8, mix(ground[1], cliff[1], 0.5));
    });
    tiles.set(level, tile);
    return tile;
  };
}
export function road() {
  return layer(W, H, (c) => {
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.beginPath();
    route.forEach(({ x, y }) => c.lineTo(x, y));
    for (const [color, width] of [
      ['#061321', 20],
      ['#476783', 16],
      ['#182d48', 13],
      ['#0b2132', 10],
      ['#66e6bd', 4],
    ] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
  });
}
