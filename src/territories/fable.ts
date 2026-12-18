// Fable: the Lantern Keep. A round stone keep under a terracotta cone, with a story-lantern burning in its open
// crown. It lobs the lantern's light in a high arc; where the tale lands, everything nearby is caught in it.
// Biome: lush emerald meadow, conifers, wildflowers.

import { INK, glow, mix, px, rnd, sprite, type Ctx, type Territory } from '../territory';

const AMBER = '#ffa033';
const GOLD = '#ffd36b';
const CORE = '#fff8e0';

// Ramps run highlight to deep shadow.
const STONE = ['#f3ead8', '#d8ccb9', '#aea39d', '#7b7081', '#51475e'];
const PLINTH = ['#d2c6b4', '#b1a69f', '#8b818e', '#62596f', '#433a50'];
const ROOF = ['#ffb27c', '#ee6a3c', '#c4432d', '#8d2a2c', '#5e1d2a'];

/** Tone across a round wall, u = -1 at the left edge to 1 at the right. Light from the upper left. */
function round(u: number): number {
  if (u < -0.8) return 1;
  if (u < -0.28) return 0;
  if (u < 0.22) return 1;
  if (u < 0.6) return 2;
  if (u < 0.86) return 3;
  return 4;
}

/** One row of a round wall: outline pixels at both ends, shaded fill between. */
function wallRow(ctx: Ctx, y: number, half: number, ramp: string[], shift = 0): void {
  px(ctx, -half - 1, y, 1, 1, INK);
  px(ctx, half, y, 1, 1, INK);
  for (let x = -half; x < half; x++) {
    const tone = Math.max(0, Math.min(4, round((x + 0.5) / half) + shift));
    px(ctx, x, y, 1, 1, ramp[tone]!);
  }
}

const DOOR = [
  '..oo..',
  '.oddo.',
  'odDDdo',
  'odDDdo',
  'odDDko',
  'odDDdo',
  'odDDdo',
];

function paintBody(ctx: Ctx): void {
  // Plinth: a wide drum with its top face showing and a curved foot.
  for (let y = -3; y <= 4; y++) wallRow(ctx, y, y === 4 ? 8 : y === 3 ? 11 : y === 2 ? 12 : 13, PLINTH, y > 1 ? 1 : 0);
  for (let x = -8; x < 8; x++) px(ctx, x, 5, 1, 1, INK);
  px(ctx, -11, 4, 3, 1, INK);
  px(ctx, 8, 4, 3, 1, INK);
  px(ctx, -12, -5, 24, 1, INK);
  wallRow(ctx, -4, 13, STONE, -1);
  px(ctx, -11, -5, 22, 1, STONE[0]!);

  // Shaft, with courses of stone picked out.
  for (let y = -25; y <= -6; y++) {
    const half = y < -16 ? 9 : 10;
    wallRow(ctx, y, half, STONE);
    const course = Math.floor((y + 25) / 4);
    for (let x = -half + 1; x < half - 1; x++) {
      const joint = (y + 25) % 4 === 3 ? rnd(x, y) < 0.7 : (x + course * 3 + 40) % 6 === 0;
      if (joint) px(ctx, x, y, 1, 1, STONE[Math.min(4, round((x + 0.5) / half) + 1)]!);
    }
  }
  px(ctx, -10, -6, 20, 1, STONE[3]!);

  // Balcony: corbel, parapet, merlons.
  wallRow(ctx, -26, 11, STONE, 2);
  wallRow(ctx, -27, 12, STONE, 1);
  wallRow(ctx, -28, 13, STONE);
  wallRow(ctx, -29, 13, STONE, -1);
  for (let x = -13; x < 13; x++) {
    if ((x + 13) % 4 < 2) {
      px(ctx, x, -31, 1, 1, INK);
      px(ctx, x, -30, 1, 1, STONE[Math.max(0, round((x + 0.5) / 13) - 1)]!);
    } else px(ctx, x, -30, 1, 1, INK);
  }
  px(ctx, -14, -30, 1, 1, INK);
  px(ctx, 13, -30, 1, 1, INK);

  // Lantern crown: two pillars and the dark of the chamber between them.
  px(ctx, -9, -38, 18, 8, INK);
  px(ctx, -6, -38, 12, 8, '#2b2234');
  px(ctx, -5, -32, 10, 2, '#3c3046');
  px(ctx, -8, -38, 1, 8, STONE[1]!);
  px(ctx, -7, -38, 1, 8, STONE[0]!);
  px(ctx, 6, -38, 1, 8, STONE[2]!);
  px(ctx, 7, -38, 1, 8, STONE[3]!);
}

function paintRoof(ctx: Ctx): void {
  for (let y = -50; y <= -39; y++) {
    const half = Math.max(1, Math.round((y + 51) * 1.08));
    wallRow(ctx, y, half, ROOF);
    // Tile shadows in staggered rows.
    if ((y + 50) % 3 === 2) {
      for (let x = -half + 1; x < half - 1; x++) {
        if ((x + y * 2 + 60) % 3 !== 0) px(ctx, x, y, 1, 1, ROOF[Math.min(4, round((x + 0.5) / half) + 1)]!);
      }
    }
  }
  px(ctx, -1, -51, 2, 1, INK);
  px(ctx, -13, -38, 26, 1, INK);
  px(ctx, -11, -38, 22, 1, ROOF[4]!);
}

let body: HTMLCanvasElement | null = null;
let roof: HTMLCanvasElement | null = null;
const OX = 18;
const OY = 54;

function layer(paint: (ctx: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 37;
  c.height = 62;
  const g = c.getContext('2d')!;
  g.translate(OX, OY);
  paint(g);
  return c;
}

function window_(ctx: Ctx, x: number, y: number, lit: boolean, time: number, phase: number): void {
  px(ctx, x - 1, y - 1, 4, 6, INK);
  if (!lit) {
    px(ctx, x, y, 2, 4, '#2b2234');
    return;
  }
  const warm = Math.sin(time * 2.3 + phase) > 0.2;
  px(ctx, x, y, 2, 4, warm ? GOLD : AMBER);
  px(ctx, x, y, 1, 2, CORE);
}

/** Embers circling the lantern. `front` picks the half of the orbit nearer the viewer. */
function embers(ctx: Ctx, time: number, count: number, spread: number, front: boolean): void {
  for (let j = 0; j < count; j++) {
    const a = time * 1.7 + (j / count) * Math.PI * 2;
    if (Math.sin(a) > 0 !== front) continue;
    const lift = Math.round(Math.sin(time * 2.2 + j * 1.9) * 1.5);
    const x = Math.cos(a) * (12 + spread);
    const y = -34 + Math.sin(a) * (3.5 + spread * 0.4) + lift;
    px(ctx, x, y, 1, 1, j % 2 === 0 ? CORE : GOLD);
    px(ctx, x - Math.sin(a), y, 1, 1, AMBER);
    if (front) glow(ctx, x, y, 2, AMBER, 0.7);
  }
}

const POST = [
  '...o...',
  '..oRo..',
  '.oRRro.',
  'oRRrrdo',
  'ooooooo',
  '.oAYAo.',
  '.oYWYo.',
  '.oAYAo.',
  '.ooooo.',
  '.oLlso.',
  '.oLlso.',
  '.oLlso.',
  '.oLlso.',
  'ooLlsoo',
  'oLLlsso',
  'ooooooo',
];

const OAK = [
  '....ooooo....',
  '..ooLLLLMoo..',
  '.oLLHLLMMMMo.',
  'oLLHLLMMMMMDo',
  'oLLLLMMLMMDDo',
  'oLLMMMMMMDMDo',
  'oMLMMMDMMDDDo',
  '.oMMMDMDDDDo.',
  '..ooDDDDDoo..',
  '....ootto....',
  '.....oTto....',
  '.....oTto....',
  '....oTTtto...',
];

const BUSH = [
  '..ooooo..',
  '.oLLMMMo.',
  'oLLMbMMDo',
  'oLMMMMbDo',
  'oMbMMDDDo',
  '.ooooooo.',
];

const BOULDER = [
  '...ooo...',
  '..oGGSo..',
  '.oGGSSso.',
  'oGSSSssDo',
  'oSSssssDo',
  '.ooooooo.',
];

const RUNESTONE = [
  '..oo.',
  '.oSso',
  '.oSso',
  'oSAso',
  'oSAso',
  'oSsso',
  'oSsDo',
  'oSsDo',
  'ooooo',
];

const LEAF_INK = '#10302c';
const FIRS = [
  { H: '#a4e06a', L: '#5fbf5a', M: '#2f8f4e', D: '#1d6142' },
  { H: '#8fd98a', L: '#46a86a', M: '#237a58', D: '#155247' },
  { H: '#c3e86e', L: '#7cc552', M: '#3f9446', D: '#24663d' },
];

function conifer(ctx: Ctx, time: number, seed: number): void {
  const pal = FIRS[Math.floor(rnd(seed, 1) * FIRS.length)]!;
  const h = 15 + Math.round(rnd(seed, 2) * 8);
  const tierH = h > 19 ? 5 : 6;
  const sway = Math.round(Math.sin(time * 1.1 + seed * 40) * 0.72);
  px(ctx, -2, -4, 4, 5, INK);
  px(ctx, -1, -4, 1, 4, '#8a5a3a');
  px(ctx, 0, -4, 1, 4, '#5a3626');
  const base = -4;
  for (let row = 0; row < h; row++) {
    const y = base - h + row;
    const tier = Math.floor(row / tierH);
    const within = row - tier * tierH;
    const half = Math.min(7, Math.max(1, Math.round(0.7 + tier * 1.25 + within * 0.95)));
    const lean = row < h * 0.45 ? sway : 0;
    const under = within === 0 && tier > 0;
    px(ctx, lean - half - 1, y, half * 2 + 2, 1, LEAF_INK);
    for (let x = -half; x < half; x++) {
      const u = (x + 0.5) / half;
      let c = u < -0.45 ? pal.L : u < 0.3 ? pal.M : pal.D;
      if (under && u > -0.5) c = pal.D;
      if (within === tierH - 1 && x === -half) c = pal.H;
      if (rnd(seed * 31 + row, x) < 0.1) c = u < 0 ? pal.H : pal.M;
      px(ctx, lean + x, y, 1, 1, c);
    }
  }
  px(ctx, sway - 1, base - h - 1, 2, 1, LEAF_INK);
  // Skirt shadow where the lowest boughs meet the trunk.
  px(ctx, -3, base, 6, 1, LEAF_INK);
}

const BLOOMS = ['#ffffff', '#ffd36b', '#ff8fb0', '#b9a6ff', '#ff7a4a'];

const territory: Territory = {
  name: 'Fable',
  color: AMBER,
  ability: 'Narrative Arc',
  description: 'Lobs a blazing story-orb in a high arc that bursts on every bug near the target.',
  damage: 14,
  interval: 1.4,
  effect: 'splash',
  biome: {
    ground: ['#2a6b3c', '#46a24a', '#86cf5c'],
    cliff: ['#3b3145', '#74625f', '#b3a084'],
    speck: '#fff3b0',
  },

  drawTower(ctx, s) {
    body ??= layer(paintBody);
    roof ??= layer(paintRoof);
    const level = Math.max(0, Math.min(6, s.compute));
    const lit = level > 0;
    const hop = s.fire > 0.55 ? -1 : 0;
    const orbiting = level >= 3 ? level - 1 : 0;

    if (lit) glow(ctx, 0, -34, 7 + level * 1.6 + s.fire * 6, AMBER, 0.16 + level * 0.05 + s.fire * 0.4);
    embers(ctx, s.time, orbiting, s.fire * 5, false);
    ctx.drawImage(body, -OX, -OY);

    // Door and windows.
    sprite(ctx, DOOR, { o: INK, d: '#8a5a3a', D: '#5e3a28', k: lit ? GOLD : '#3a2a26' }, -3, -12);
    if (lit) px(ctx, -1, -11, 2, 1, AMBER);
    window_(ctx, -6, -22, level >= 1, s.time, 0);
    window_(ctx, 4, -19, level >= 2, s.time, 2);

    // The great banner and the corner pennants arrive with more compute.
    if (level >= 4) {
      px(ctx, -2, -25, 5, 11, INK);
      px(ctx, -1, -25, 3, 9, AMBER);
      px(ctx, -1, -25, 1, 9, GOLD);
      px(ctx, 0, -21, 1, 3, CORE);
      px(ctx, 0, -16, 1, 1, INK);
    }
    if (level >= 5) {
      for (const side of [-1, 1]) {
        const x = side < 0 ? -13 : 12;
        px(ctx, x, -37, 1, 7, INK);
        const flap = Math.sin(s.time * 5 + side) > 0 ? 0 : 1;
        px(ctx, x + 1, -37 + flap, 3, 2, AMBER);
        px(ctx, x + 1, -37 + flap, 1, 1, GOLD);
      }
    }

    // The lantern itself.
    const pulse = Math.sin(s.time * 2.6) * 0.5;
    const r = lit ? Math.round(2 + level * 0.22 + pulse * 0.5 + s.fire * 1.5) : 2;
    if (lit) {
      const hot = s.fire > 0.3;
      for (let dy = -r; dy <= r; dy++) {
        const half = Math.round(Math.sqrt(r * r - dy * dy + 0.8));
        px(ctx, -half, -34 + dy, half * 2 + 1, 1, hot ? GOLD : AMBER);
      }
      px(ctx, -r + 1, -35, r * 2 - 1, r, hot ? CORE : GOLD);
      px(ctx, -1, -36, 2, 2, CORE);
      glow(ctx, 0, -34, 4 + level * 0.8 + s.fire * 5, GOLD, 0.5 + level * 0.06 + s.fire * 0.5);
    } else {
      px(ctx, -2, -35, 4, 3, '#5b4c52');
      px(ctx, -1, -35, 2, 1, '#786a70');
    }

    ctx.drawImage(roof, -OX, -OY + hop);
    // Finial and pennant.
    px(ctx, -1, -52 + hop, 2, 2, lit ? GOLD : '#8d8390');
    const wave = Math.floor(s.time * 6) % 3;
    px(ctx, 1, -52 + hop, 2, 2, AMBER);
    px(ctx, 3, -52 + hop + (wave === 1 ? 1 : 0), 2, 2, wave === 2 ? GOLD : AMBER);
    px(ctx, 5, -51 + hop - (wave === 0 ? 1 : 0), 1, 1, AMBER);

    embers(ctx, s.time, orbiting, s.fire * 5, true);

    // At full power the roof itself is haloed and sparks climb off it.
    if (level >= 6) {
      for (let j = 0; j < 5; j++) {
        const life = (s.time * 0.7 + j * 0.2) % 1;
        const x = Math.round(Math.sin(j * 2.6 + s.time) * (9 - life * 6));
        ctx.globalAlpha = 1 - life;
        px(ctx, x, Math.round(-40 - life * 11), 1, 1, life < 0.4 ? CORE : GOLD);
      }
      ctx.globalAlpha = 1;
      glow(ctx, 0, -46, 9, AMBER, 0.3 + 0.12 * Math.sin(s.time * 3));
    }
  },

  drawSatellite(ctx, s) {
    const hot = s.fire > 0.25;
    const flick = rnd(s.seed, Math.floor(s.time * 7)) > 0.5;
    sprite(ctx, POST, {
      o: INK, R: ROOF[1]!, r: ROOF[2]!, d: ROOF[3]!, L: STONE[1]!, l: STONE[2]!, s: STONE[3]!,
      A: hot ? GOLD : AMBER, Y: hot ? CORE : flick ? GOLD : mix(GOLD, AMBER, 0.5), W: CORE,
    }, -3, -15);
    glow(ctx, 0, -9, 4 + s.fire * 5, AMBER, 0.5 + s.fire * 0.5 + (flick ? 0.1 : 0));
  },

  drawProp(ctx, s) {
    if (s.size === 0) {
      if (s.seed > 0.82) {
        sprite(ctx, OAK, {
          o: LEAF_INK, H: '#d2ee7c', L: '#8fd05a', M: '#55a84a', D: '#2f7a43', T: '#8a5a3a', t: '#5a3626',
        }, -6, -12);
      } else conifer(ctx, s.time, s.seed);
      return;
    }
    if (s.size === 1) {
      if (s.seed < 0.42) {
        sprite(ctx, BUSH, { o: LEAF_INK, L: '#8fd05a', M: '#4fa64a', D: '#2a7040', b: s.seed < 0.2 ? '#ff5a5a' : GOLD }, -4, -5);
      } else if (s.seed < 0.78) {
        sprite(ctx, BOULDER, { o: INK, G: '#7cc552', S: '#c9c6c4', s: '#95909c', D: '#625c70' }, -4, -5);
      } else {
        const on = 0.5 + 0.5 * Math.sin(s.time * 1.8 + s.seed * 20);
        sprite(ctx, RUNESTONE, { o: INK, S: '#c9c6c4', s: '#95909c', D: '#625c70', A: on > 0.5 ? GOLD : AMBER }, -2, -8);
        glow(ctx, 0, -4, 3, AMBER, on * 0.6);
      }
      return;
    }
    const kind = Math.floor(s.seed * 5);
    if (kind === 4) {
      // A red-capped mushroom.
      px(ctx, -1, -3, 3, 1, '#e5383b');
      px(ctx, -2, -2, 5, 1, '#c22b34');
      px(ctx, 0, -3, 1, 1, '#ffffff');
      px(ctx, 0, -1, 1, 2, '#f3ead8');
      return;
    }
    if (kind === 3) {
      // Tall grass that bends with the breeze.
      const bend = Math.sin(s.time * 1.4 + s.seed * 30) > 0.3 ? 1 : 0;
      px(ctx, -1, -2, 1, 3, '#2a6b3c');
      px(ctx, 1, -3, 1, 4, '#2f8f4e');
      px(ctx, -1 + bend, -3, 1, 1, '#86cf5c');
      px(ctx, 1 + bend, -4, 1, 1, '#a4e06a');
      px(ctx, 0, -1, 1, 2, '#46a24a');
      return;
    }
    // Wildflowers, nodding.
    const nod = Math.sin(s.time * 1.6 + s.seed * 50) > 0.4 ? 1 : 0;
    const bloom = BLOOMS[Math.floor(rnd(s.seed, 3) * BLOOMS.length)]!;
    px(ctx, 0, -2, 1, 3, '#2a6b3c');
    px(ctx, nod, -3, 1, 1, bloom);
    px(ctx, -2, -1, 1, 2, '#2a6b3c');
    px(ctx, -2, -2, 1, 1, kind === 0 ? '#ffffff' : bloom);
    if (kind > 0) {
      px(ctx, 2, 0, 1, 1, '#2a6b3c');
      px(ctx, 2, -1, 1, 1, BLOOMS[kind]!);
    }
  },

  drawShot(ctx, s) {
    // The lantern's light thrown high: a bright orb trailing embers that sag behind it.
    const dx = s.x1 - s.x0;
    const dy = s.y1 - s.y0;
    const arc = 16 + Math.min(14, Math.hypot(dx, dy) * 0.16);
    const at = (t: number): [number, number] => [s.x0 + dx * t, s.y0 + dy * t - Math.sin(t * Math.PI) * arc];
    for (let j = 7; j >= 1; j--) {
      const t = s.t - j * 0.042;
      if (t < 0) continue;
      const [x, y] = at(t);
      ctx.globalAlpha = 1 - j / 8;
      px(ctx, x + (rnd(j, Math.floor(s.time * 30)) - 0.5) * 2, y + j * 0.5, j < 3 ? 2 : 1, j < 3 ? 2 : 1, j < 4 ? GOLD : AMBER);
    }
    ctx.globalAlpha = 1;
    const [x, y] = at(s.t);
    px(ctx, x - 2, y - 1, 5, 3, AMBER);
    px(ctx, x - 1, y - 2, 3, 5, AMBER);
    px(ctx, x - 1, y - 1, 3, 3, GOLD);
    px(ctx, x, y, 1, 1, CORE);
    px(ctx, x - 1, y - 1, 1, 1, CORE);
    glow(ctx, x, y, 6, AMBER, 0.9);
  },
};

export default territory;
