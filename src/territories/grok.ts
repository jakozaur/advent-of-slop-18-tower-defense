// Grok's storm highland: a basalt spire that forks lightning down the lane.
// Tower stamped at (-16, -50): x -16..16, y -50..3, inside -18..18 and -52..6.

import { INK, glow, mix, px, rnd, sprite, type Ctx, type PropState, type SatelliteState, type ShotState, type Territory, type TowerState } from '../territory';

const COLOR = '#ffe94a';
const HOT = '#fff6b8';
const WHITE = '#fffef6';
const AMBER = '#c48a18';
const DEAD = '#3a4558';

const STONE_H = '#d4cce4';
const STONE_L = '#8c84a4';
const STONE_B = '#564e68';
const STONE_D = '#3a3448';
const STONE_K = '#1c1828';
const METAL_Q = '#e8f0f6';
const METAL_N = '#8ea2b6';
const METAL_Z = '#314052';
const COPPER_T = '#f6c888';
const COPPER_S = '#d0843c';
const COPPER_R = '#6e3c18';

const HEATHER_D = '#3a2858';
const HEATHER = '#7a52a8';
const HEATHER_H = '#e8c8ff';
const NEEDLE_D = '#1a2820';
const NEEDLE = '#2c4034';
const NEEDLE_H = '#4e6854';
const TRUNK = '#4a3428';
const TRUNK_H = '#7a5640';

// 33 x 54. Forked crown, storm gem, copper throat, shaft, buttress rods, plinth.
const TOWER: readonly string[] = [
  '................K................',
  '...............KqK...............',
  '......KKK......KnK...............',
  '...KKKfnnK....KqnnK..............',
  '..KffffnnnK...KlbdK.....KKK......',
  '..KqqqnnnnnK.KhlbdbK...KqffKKK...',
  '...KKqqqqqnqKbdddkkK..KqffffnKK..',
  '.....KKKqqnnqnbddddbKKnzzzzKK....',
  '........KKqqqqqlbbbnnnnnKKK......',
  '..........KhhlllbbnnnzzK.........',
  '.........KhhlllbbbdddkkK.........',
  '.........KhhbbbdKdkkkkkK.........',
  '........KhhllllKfKddddkdK........',
  '........KhhlllKfffKdddkkK........',
  '........KhhllKffWffKddkkK........',
  '.........KhhKffWWWffKkkK.........',
  '.........KhhlKfWWWfKdkkK.........',
  '..........KhhlKfWfKddkK..........',
  '..........KhhllKfKdddkK..........',
  '.........KhhbbbdKdkkkkdK.........',
  '.........KstststrsrsrsrK.........',
  '.........KstststrsrsrsrK.........',
  '........KhhllllbbbddddkdK........',
  '........KhhbbbbdddkkkkKkK........',
  '........KhhllllbbbdddKcKK........',
  '........KhhlllWWWWddddKcK........',
  '........KhhlllWWWWddddKcK........',
  '........KhhbbbWWWWkkkkkKK........',
  '.KKKKKKKhllbbbbbdddddkKkK........',
  '.KffqhhhlllbbbbbdddddKcKK........',
  '.KqqqKKKlllbbbbbdddddKcKK........',
  '.KnzK...KhhbbbbdddkkKcKkK........',
  '.KldK...KhhhhlllllbbbKcKbKKKKKKK.',
  '.KldK...KhhhhllXXXXbbbKddbbbnffK.',
  '.KldK...KhhhhllXXXXbbbbddKKKzzzK.',
  '.KbkK...KhhbbbbXXXXkkkKkK...KnzK.',
  '.KldK...KhhllllbbbdddKcKK...KldK.',
  '.KldK...KhhllllbbbddddKcK...KldK.',
  '.KldK...KhhllllbbbdddKcKK...KldK.',
  '.KbkK...KhhbbZZZZdkkkkKkK...KbkK.',
  '.KldK.KKhhlllZZZZbbddddkdKK.KldK.',
  '.KldK.KhhhlllZZZZbbddKdkkdK.KldK.',
  '.KldK.KhhhllllbbbbbdKcKkkkK.KldK.',
  '.KbkK.KhhhbbbbdddddkkKcKkkK.KbkK.',
  '.KldK.KhhhllllbbbbbdddKkkkK.KldK.',
  'KhhhhKhllllllbbbbbbbddddddbKdkkdK',
  'KhhhhhlllllllbbbbbbbddddddddkkkkK',
  'KhhhhhbbbbbbbdduubbdkkkkkkkkkkkkK',
  'KhhhhhlllllllbbbuubbdddddddkkkkkK',
  'KhhhhhlllllllbbbbuubdddddddkkkkkK',
  'KKKKKKKllllllbbbbbbbddddddKKKKKKK',
  '.......KhhhbbbbddddkkkkkkK.......',
  '.......KhhhllllbbbbddddkkK.......',
  '.......KKKKKKKKKKKKKKKKKKK.......',
];

// Lightning rod satellite, 9 x 12, stamped at (-4, -13).
const SATELLITE: readonly string[] = [
  '....K....',
  '...KfK...',
  '..Kq.qK..',
  '...KnK...',
  '...KqK...',
  '..KlbkK..',
  '.KlbbbkK.',
  '.KlbddkK.',
  'KllbdddkK',
  'KlbdddkK.',
  '.KKKKKKK.',
  '..K...K..',
];

const PINE: readonly string[] = [
  '......K......',
  '.....KNK.....',
  '....KNMnK....',
  '...KNMMnK....',
  '..KNMMMnK....',
  '..KNMMnKK....',
  '.KNMMMnK.....',
  'KNMMMMnnK....',
  '.KNMMMnnK....',
  '..KNMMnK.....',
  '...KTTK......',
  '...KTtK......',
  '....KTK......',
  '...KTtK......',
  '..KKTTKK.....',
];

const MENHIR: readonly string[] = [
  '....K....',
  '...KqK...',
  '...KfK...',
  '..KhlkK..',
  '..KlbkK..',
  '..KlukK..',
  '.KhlbkK..',
  '.KlbdkK..',
  '.KlbdK...',
  'KhlbdkK..',
  'KlbddkK..',
  'KlbddkK..',
  '.KKKKKK..',
];

const PYLON: readonly string[] = [
  '...K...',
  '..KfK..',
  '.Kq.qK.',
  '..KnK..',
  '..KnK..',
  '..KqK..',
  '..KnK..',
  '.KlbkK.',
  '.KlbkK.',
  'KlbbdkK',
  'KlbddkK',
  '.KKKKK.',
];

const BOULDER: readonly string[] = [
  '..KKKKKKK..',
  '.KhhllldkK.',
  'KhhlllbddkK',
  'KhllbbdddkK',
  'KhlbbbbddkK',
  'KbbbbbddkK.',
  '.KKKKKKKK..',
];

const BUSH: readonly string[] = [
  '..K...K..',
  '.KpHpHpK.',
  'KpHHHHpHK',
  'KHHHvHvHK',
  '.KHHHvHK.',
  '..KKKKKK.',
  '...K.K.K.',
];

const TUFT: readonly string[] = [
  '.K.H.K.',
  'KpHpHpK',
  '.KHHHK.',
  '..KKK..',
];

const PEBBLE: readonly string[] = [
  '.KKKK.',
  'KhlbkK',
  '.KKKK.',
];

const SPARK_STONE: readonly string[] = [
  '.KKK.',
  'KhfK.',
  'KbdkK',
  '.KKK.',
];

function lit(compute: number, tier: number, fire: number, awake: string): string {
  if (compute < tier) return DEAD;
  if (fire > 0.45 || compute >= 6) return WHITE;
  if (compute >= tier + 2) return HOT;
  return awake;
}

function palette(s: TowerState): Record<string, string> {
  const pulse = rnd(2, Math.floor(s.time * 11));
  const crackOn = s.compute >= 3 && pulse > 0.22;
  return {
    K: INK,
    h: s.selected ? mix(STONE_H, COLOR, 0.18) : STONE_H,
    l: STONE_L,
    b: STONE_B,
    d: STONE_D,
    k: STONE_K,
    q: METAL_Q,
    n: METAL_N,
    z: METAL_Z,
    t: COPPER_T,
    s: COPPER_S,
    r: COPPER_R,
    f: lit(s.compute, 1, s.fire, COLOR),
    W: lit(s.compute, 2, s.fire, HOT),
    X: lit(s.compute, 4, s.fire, COLOR),
    Z: lit(s.compute, 5, s.fire, HOT),
    u: lit(s.compute, 6, s.fire, COLOR),
    c: crackOn ? lit(s.compute, 3, s.fire, COLOR) : s.compute >= 3 ? AMBER : STONE_D,
  };
}

function banner(ctx: Ctx, x: number, y: number, time: number, bright: boolean): void {
  px(ctx, x, y, 1, 4, INK);
  const wave = Math.round(Math.sin(time * 3.1));
  for (let row = 0; row < 3; row++) {
    const len = 3 - row;
    for (let col = 1; col <= len; col++) {
      const edge = col === len;
      const cloth = bright && row === 0 ? WHITE : row === 2 ? AMBER : COLOR;
      px(ctx, x - col, y + row + (col > 1 ? wave : 0), 1, 1, edge ? INK : cloth);
    }
  }
}

function drawTower(ctx: Ctx, s: TowerState): void {
  const compute = Math.max(0, Math.min(6, Math.round(s.compute)));
  const recoil = s.fire > 0.4 ? 1 : 0;
  const aimLen = Math.hypot(s.aimX, s.aimY);
  const lean = aimLen > 0 ? Math.max(-2, Math.min(2, Math.round((s.aimX / aimLen) * 2))) : 0;

  sprite(ctx, TOWER, palette({ ...s, compute }), -16, -50 + recoil);

  if (compute <= 0) {
    px(ctx, 0, -49 + recoil, 1, 1, METAL_N);
    return;
  }

  const bob = Math.round(Math.sin(s.time * 2.2) * 1);
  const tipY = Math.max(-51, -49 + bob + recoil);
  px(ctx, lean, tipY, 1, 1, s.fire > 0.4 ? WHITE : HOT);
  px(ctx, lean, tipY + 1, 1, 1, COLOR);
  glow(ctx, lean, tipY + 2, 2, COLOR, 0.45 + s.fire * 0.4);

  const gemY = -35 + recoil;
  const strength = Math.min(1, 0.32 + compute * 0.09 + s.fire * 0.45);
  glow(ctx, lean, gemY, Math.min(8, 2 + compute), COLOR, strength);
  if (compute >= 4) glow(ctx, 0, gemY, 3, HOT, 0.35 + s.fire * 0.4);

  // A charge climbs the mast.
  const climb = Math.floor((s.time * 6) % 8);
  px(ctx, 0, -41 - climb + recoil, 1, 1, climb > 5 ? WHITE : COLOR);

  if (compute >= 3) banner(ctx, -14, -45 + recoil, s.time, compute >= 6);

  if (compute >= 5) {
    const motes = compute >= 6 ? 3 : 1;
    for (let i = 0; i < motes; i++) {
      const ang = s.time * 1.7 + i * 2.2;
      const mx = Math.round(Math.cos(ang) * (6 + (i === 2 ? 1 : 0)));
      const my = Math.round(gemY + Math.sin(ang) * 3);
      px(ctx, mx, my, 1, 1, i === 0 ? WHITE : COLOR);
    }
  }

  if (s.fire > 0.2) {
    const ray = Math.min(5, Math.round(2 + s.fire * 3));
    px(ctx, -ray, gemY, ray * 2 + 1, 1, HOT);
    px(ctx, 0, gemY - ray, 1, ray * 2 + 1, WHITE);
    px(ctx, -ray + 1, gemY - ray + 1, 1, 1, COLOR);
    px(ctx, ray - 1, gemY - ray + 1, 1, 1, COLOR);
  }

  if (s.selected) {
    const cyc = (s.time * 8) % 12;
    px(ctx, -6, -2 - cyc + recoil, 1, 1, HOT);
    px(ctx, 6, -8 - ((s.time * 8 + 5) % 12) + recoil, 1, 1, COLOR);
  }
}

function drawSatellite(ctx: Ctx, s: SatelliteState): void {
  const phase = s.time * 8 + s.index * 1.7 + s.seed * 5;
  const spark = rnd(s.seed, Math.floor(phase)) > 0.4;
  const recoil = s.fire > 0.35 ? 1 : 0;
  sprite(ctx, SATELLITE, {
    K: INK,
    q: METAL_Q,
    n: METAL_N,
    l: STONE_L,
    b: STONE_B,
    d: STONE_D,
    k: STONE_K,
    f: s.fire > 0.4 ? WHITE : spark ? HOT : COLOR,
  }, -4, -13 + recoil, s.seed > 0.5);
  const tip = Math.max(-15, -13 + recoil - (spark ? 1 : 0));
  px(ctx, 0, tip, 1, 1, s.fire > 0.3 ? WHITE : COLOR);
  glow(ctx, 0, -12 + recoil, 3, COLOR, 0.45 + s.fire * 0.4);
  if (s.selected) glow(ctx, 0, 0, 2, COLOR, 0.25);
}

function drawProp(ctx: Ctx, s: PropState): void {
  const variant = Math.floor(rnd(s.seed, 1) * 3) % 3;
  const flip = rnd(s.seed, 2) > 0.5;
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 2.2 + s.seed * 6);

  if (s.size === 0) {
    if (variant === 0) {
      sprite(ctx, PINE, {
        K: INK, N: NEEDLE_H, M: NEEDLE, n: NEEDLE_D, T: TRUNK, t: TRUNK_H,
      }, -6, -15, flip);
      if (pulse > 0.72) px(ctx, flip ? -2 : 1, -12, 1, 1, COLOR);
    } else if (variant === 1) {
      sprite(ctx, MENHIR, {
        K: INK, q: METAL_Q, f: pulse > 0.55 ? COLOR : DEAD,
        h: STONE_H, l: STONE_L, b: STONE_B, d: STONE_D, k: STONE_K,
        u: pulse > 0.8 ? HOT : HEATHER,
      }, -4, -13, flip);
      if (pulse > 0.6) glow(ctx, 0, -11, 2, COLOR, 0.3);
    } else {
      sprite(ctx, PYLON, {
        K: INK, q: METAL_Q, n: METAL_N, f: pulse > 0.5 ? HOT : COLOR,
        l: STONE_L, b: STONE_B, d: STONE_D, k: STONE_K,
      }, -3, -12, flip);
      glow(ctx, 0, -12, 2, COLOR, 0.28 + pulse * 0.2);
    }
    return;
  }

  if (s.size === 1) {
    if (variant === 0) {
      sprite(ctx, BOULDER, {
        K: INK, h: STONE_H, l: STONE_L, b: STONE_B, d: STONE_D, k: STONE_K,
      }, -5, -7, flip);
    } else {
      sprite(ctx, BUSH, {
        K: INK, H: HEATHER_H, p: HEATHER, v: HEATHER_D,
      }, -4, -7, flip);
      if (pulse > 0.75) px(ctx, flip ? -1 : 1, -7, 1, 1, HEATHER_H);
    }
    return;
  }

  if (variant === 0) {
    sprite(ctx, TUFT, { K: INK, H: HEATHER_H, p: HEATHER }, -3, -4, flip);
  } else if (variant === 1) {
    sprite(ctx, PEBBLE, { K: INK, h: STONE_H, l: STONE_L, b: STONE_B, k: STONE_K }, -3, -3, flip);
  } else {
    sprite(ctx, SPARK_STONE, {
      K: INK, h: STONE_H, f: pulse > 0.5 ? COLOR : DEAD, b: STONE_B, d: STONE_D, k: STONE_K,
    }, -2, -4, flip);
  }
}

function drawShot(ctx: Ctx, s: ShotState): void {
  const dx = s.x1 - s.x0;
  const dy = s.y1 - s.y0;
  const dist = Math.hypot(dx, dy) || 1;
  const steps = Math.max(4, Math.min(14, Math.round(dist / 7)));
  const nx = -dy / dist;
  const ny = dx / dist;
  const flick = Math.floor(s.time * 24);
  const pts: { x: number; y: number }[] = [{ x: s.x0, y: s.y0 }];
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const jag = (rnd(i * 2.17, flick) - 0.5) * 8 * Math.sin(u * Math.PI);
    pts.push({ x: s.x0 + dx * u + nx * jag, y: s.y0 + dy * u + ny * jag });
  }
  const head = Math.max(1, Math.min(steps, Math.round((0.12 + 0.88 * s.t) * steps)));
  for (let i = 1; i <= head; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const span = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y)));
    const core = i > head - 2 ? WHITE : COLOR;
    const edge = i > head - 3 ? HOT : AMBER;
    for (let k = 0; k <= span; k++) {
      const u = k / span;
      const x = a.x + (b.x - a.x) * u;
      const y = a.y + (b.y - a.y) * u;
      px(ctx, x + nx, y + ny, 1, 1, edge);
      px(ctx, x, y, 1, 1, core);
    }
  }
  if (head > 4) {
    const mid = pts[head - 2]!;
    const dir = rnd(s.x0 + s.y1, 3) > 0.5 ? 1 : -1;
    for (let k = 1; k <= 4; k++) px(ctx, mid.x + nx * dir * k, mid.y + ny * dir * k, 1, 1, HOT);
  }
  const tip = pts[head]!;
  glow(ctx, tip.x, tip.y, 3, COLOR, 0.7);
  if (s.t < 0.2) glow(ctx, s.x0, s.y0, 3, HOT, 1 - s.t / 0.2);
  if (s.t > 0.78) glow(ctx, s.x1, s.y1, 4, WHITE, (s.t - 0.78) / 0.22);
}

const grok: Territory = {
  name: 'Grok',
  color: COLOR,
  ability: 'Storm Fork',
  description: 'A bolt strikes the lead enemy, then leaps to the next two down the lane.',
  damage: 10,
  interval: 1,
  effect: 'chain',
  biome: {
    ground: ['#322848', '#5a4578', '#9a78b8'],
    cliff: ['#1a1822', '#3c3a4c', '#726e82'],
    speck: '#f4d2ff',
  },
  drawTower,
  drawSatellite,
  drawProp,
  drawShot,
};

export default grok;
