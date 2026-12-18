import {
  INK,
  glow,
  mix,
  px,
  rnd,
  sprite,
  type Ctx,
  type PropState,
  type SatelliteState,
  type ShotState,
  type Territory,
  type TowerState,
} from '../territory';

const CORAL = '#ff7868';
const CORAL_LIGHT = '#ffb09d';
const CORAL_DARK = '#b84b4d';
const GOLD_HI = '#ffe39a';
const GOLD = '#f6bd4a';
const GOLD_SHADOW = '#c77a2e';
const GOLD_DEEP = '#744022';
const CREAM = '#fff0c2';
const STONE_HI = '#d8c7b1';
const STONE_LIT = '#b7a58f';
const STONE_BASE = '#8b7d72';
const STONE_SHADOW = '#5c5457';
const STONE_DEEP = '#3c3742';
const ROOF_HI = '#ff9a7f';
const ROOF_BASE = '#e65f50';
const ROOF_SHADOW = '#a63d3f';
const ROOF_DEEP = '#642d38';
const WOOD_HI = '#c98b4b';
const WOOD = '#8b5834';
const WOOD_DARK = '#503426';
const SAIL_HI = '#f7d8b4';
const SAIL_BASE = '#d99a78';
const SAIL_SHADOW = '#9b5c55';
const SAIL_DIM = '#685d5d';
const DARK = '#282531';

type Box = readonly [number, number, number, number];

const TOWER_BOX: Box = [-17, 17, -51, 5];
const SATELLITE_BOX: Box = [-6, 6, -15, 2];
const PROP_BOXES: Record<PropState['size'], Box> = {
  0: [-8, 8, -26, 2],
  1: [-6, 6, -10, 2],
  2: [-4, 4, -4, 1],
};

const WINDOWS: readonly (readonly [number, number])[] = [
  [-3, -26],
  [3, -22],
  [-5, -17],
  [4, -13],
  [-5, -8],
  [5, -5],
];

const HUB = [
  '..kkk..',
  '.kRRRk.',
  'kRhwRRk',
  'kRwwRRk',
  'kRRRRdk',
  '.kRddk.',
  '..kkk..',
];

const PENNANT_A = [
  'kkkk',
  'kCCk',
  'kCCk',
  'kCck',
  'kkk.',
];

const PENNANT_B = [
  'kkkk',
  'kCCk',
  'kCck',
  'kCck',
  'kkk.',
];

const LEAF = [
  '.k.',
  'khk',
  '.k.',
];

const FLOWER = [
  '..k..',
  '.kbk.',
  'kbwbk',
  '.kbk.',
  '..k..',
];

function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, size = 1): void {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const offset = Math.floor(size / 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    px(ctx, x0 + (x1 - x0) * t - offset, y0 + (y1 - y0) * t - offset, size, size, color);
  }
}

function glowIn(ctx: Ctx, x: number, y: number, radius: number, color: string, strength: number, box: Box): void {
  const r = Math.floor(Math.min(radius, x - box[0], box[1] - x, y - box[2], box[3] - y));
  if (r >= 1) glow(ctx, x, y, r, color, strength);
}

function blob(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lit: string,
  base: string,
  shade: string,
): void {
  for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry) + 1; y++) {
    for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx) + 1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d > 1.12) continue;
      let color = INK;
      if (d <= 0.72) {
        color = dx + dy < -0.42 ? lit : dx + dy > 0.38 ? shade : base;
        if (d > 0.46 && ((x + y) & 1) === 0) color = base;
        if (dx < -0.34 && dy < -0.28) color = lit;
      }
      px(ctx, x, y, 1, 1, color);
    }
  }
}

function sailBlade(ctx: Ctx, cx: number, cy: number, angle: number, level: number): void {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const nx = -uy;
  const ny = ux;
  const lit = level > 0;
  for (let r = 4; r <= 14; r++) {
    const half = 2 + Math.floor((r - 4) / 4);
    for (let q = 0; q <= half + 1; q++) {
      const edge = q === 0 || q === half + 1 || r === 4 || r === 14;
      let color = INK;
      if (!edge) {
        color = q === half ? SAIL_SHADOW : (Math.floor(r / 3) + Math.floor(q / 2)) % 2 === 0 ? SAIL_HI : SAIL_BASE;
        if (!lit) color = q === half ? SAIL_DIM : mix(SAIL_DIM, INK, 0.18);
        if (lit && r >= 12 && q >= half - 1) color = level >= 6 ? GOLD_HI : level >= 3 ? CORAL : SAIL_BASE;
      }
      px(ctx, cx + ux * r + nx * q, cy + uy * r + ny * q, 1, 1, color);
    }
  }
  line(ctx, cx + ux, cy + uy, cx + ux * 15, cy + uy * 15, INK, 3);
  line(ctx, cx + ux * 2, cy + uy * 2, cx + ux * 15, cy + uy * 15, lit ? WOOD_HI : WOOD_DARK, 1);
  if (lit && level >= 4) {
    px(ctx, cx + ux * 15 + nx, cy + uy * 15 + ny, 1, 1, level >= 6 ? CREAM : CORAL_LIGHT);
  }
}

function drawSails(ctx: Ctx, cx: number, cy: number, time: number, level: number, fire: number): void {
  const angle = level > 0 ? time * (0.5 + level * 0.2) - fire * 0.12 : 0.28;
  for (let i = 0; i < 4; i++) sailBlade(ctx, cx, cy, angle + i * Math.PI / 2, level);
  sprite(ctx, HUB, {
    k: INK,
    R: level > 0 ? ROOF_BASE : ROOF_DEEP,
    r: level > 0 ? ROOF_HI : ROOF_SHADOW,
    d: ROOF_DEEP,
    h: level >= 6 ? CREAM : level > 0 ? CORAL_LIGHT : SAIL_DIM,
    w: level > 0 ? CORAL : SAIL_DIM,
  }, cx - 3, cy - 3);
}

function drawTower(ctx: Ctx, s: TowerState): void {
  const level = Math.max(0, Math.min(6, Math.round(s.compute)));
  const lit = level > 0;
  const recoil = Math.round(s.fire);
  const aimLength = Math.hypot(s.aimX, s.aimY);
  const ax = aimLength > 0 ? s.aimX / aimLength : 0;
  const ay = aimLength > 0 ? s.aimY / aimLength : 0;
  const hubX = Math.max(-1, Math.min(1, Math.round(ax * (1 + s.fire))));
  const hubY = -33 + Math.max(-1, Math.min(1, Math.round(ay * (1 + s.fire))));
  const stoneHi = lit ? STONE_HI : mix(STONE_HI, INK, 0.42);
  const stoneLit = lit ? STONE_LIT : mix(STONE_LIT, INK, 0.42);
  const stoneBase = lit ? STONE_BASE : mix(STONE_BASE, INK, 0.42);
  const stoneShadow = lit ? STONE_SHADOW : mix(STONE_SHADOW, INK, 0.35);
  const roofHi = lit ? ROOF_HI : mix(ROOF_HI, INK, 0.45);
  const roofBase = lit ? ROOF_BASE : mix(ROOF_BASE, INK, 0.45);
  const roofShadow = lit ? ROOF_SHADOW : mix(ROOF_SHADOW, INK, 0.4);

  ctx.save();
  ctx.translate(0, recoil);

  if (lit) {
    glowIn(ctx, hubX, hubY, level >= 6 ? 16 : 3 + level, CORAL, 0.12 + level * 0.045 + (s.selected ? 0.08 : 0), TOWER_BOX);
  }

  for (let y = -30; y <= 2; y++) {
    const half = 7 + Math.floor((y + 30) / 6);
    const course = Math.floor((y + 30) / 5);
    px(ctx, -half, y, half, 1, course % 2 === 0 ? stoneLit : stoneBase);
    px(ctx, 0, y, half, 1, stoneBase);
    px(ctx, 2, y, half - 2, 1, stoneShadow);
    px(ctx, -half, y, 1, 1, INK);
    px(ctx, half - 1, y, 1, 1, INK);
    if ((y + 30) % 5 === 0) {
      px(ctx, -half + 1, y, half * 2 - 2, 1, stoneShadow);
      px(ctx, -half + 1, y, Math.max(1, half - 2), 1, stoneHi);
    } else {
      const jointA = course % 2 === 0 ? -4 : 3;
      const jointB = course % 2 === 0 ? 4 : -5;
      if (Math.abs(jointA) < half - 1) px(ctx, jointA, y, 1, 1, stoneShadow);
      if (Math.abs(jointB) < half - 1) px(ctx, jointB, y, 1, 1, STONE_DEEP);
    }
  }

  px(ctx, -13, 2, 26, 1, stoneHi);
  px(ctx, -14, 3, 28, 2, INK);
  px(ctx, -13, 3, 26, 2, stoneBase);
  px(ctx, -13, 3, 13, 1, stoneLit);
  px(ctx, 0, 4, 13, 1, stoneShadow);
  px(ctx, -13, 5, 26, 1, INK);

  px(ctx, -1, -8, 3, 1, INK);
  px(ctx, -2, -7, 5, 1, INK);
  px(ctx, -3, -6, 7, 1, INK);
  px(ctx, -3, -5, 1, 8, INK);
  px(ctx, 3, -5, 1, 8, INK);
  px(ctx, -1, -7, 3, 1, DARK);
  px(ctx, -2, -6, 5, 1, DARK);
  px(ctx, -2, -5, 5, 8, DARK);
  px(ctx, -2, -5, 2, 8, WOOD_DARK);
  px(ctx, 1, -5, 1, 8, STONE_DEEP);
  if (lit) {
    px(ctx, 0, -4, 1, 6, level >= 5 ? GOLD_HI : CORAL);
    if (level >= 4) px(ctx, -1, -2, 3, 1, CORAL_LIGHT);
  }
  px(ctx, -4, 3, 9, 1, stoneHi);

  WINDOWS.forEach(([x, y], index) => {
    const awake = index < level;
    px(ctx, x - 1, y - 1, 4, 5, INK);
    px(ctx, x, y, 2, 3, awake ? (level >= 5 ? GOLD_HI : CORAL_LIGHT) : DARK);
    px(ctx, x, y + 1, 2, 1, INK);
    if (awake) px(ctx, x, y, 1, 1, level >= 6 ? CREAM : CORAL);
  });

  for (let y = -44; y <= -32; y++) {
    const half = 1 + Math.floor((y + 44) * 0.7);
    const course = Math.floor((y + 44) / 3);
    px(ctx, -half, y, half * 2 + 1, 1, INK);
    px(ctx, -half + 1, y, Math.max(0, half - 1), 1, course % 2 === 0 ? roofHi : roofBase);
    px(ctx, 1, y, Math.max(0, half - 1), 1, course % 2 === 0 ? roofBase : roofShadow);
    if (half > 1) px(ctx, 0, y, 1, 1, roofBase);
    if ((y + 44) % 3 === 0 && half > 2) {
      px(ctx, -half + 2, y, half * 2 - 3, 1, ROOF_DEEP);
      px(ctx, -half + 2, y, Math.max(1, half - 3), 1, roofShadow);
    }
  }
  px(ctx, -11, -31, 23, 2, INK);
  px(ctx, -10, -31, 20, 1, roofHi);
  px(ctx, -10, -30, 20, 1, roofShadow);
  px(ctx, 0, -47, 1, 3, INK);
  px(ctx, -1, -46, 3, 1, lit ? CORAL : ROOF_DEEP);

  if (level >= 3) {
    px(ctx, 13, -21, 1, 24, INK);
    px(ctx, 14, -21, 1, 23, WOOD_HI);
    sprite(ctx, Math.floor(s.time * 2.2) % 2 === 0 ? PENNANT_A : PENNANT_B, {
      k: INK,
      C: level >= 6 ? GOLD : CORAL,
      c: level >= 6 ? CORAL_LIGHT : CORAL_DARK,
    }, 14, -21);
  }

  if (level >= 4) {
    for (const x of [-10, 10]) {
      px(ctx, x - 2, 0, 5, 2, INK);
      px(ctx, x - 1, -1, 3, 2, STONE_DEEP);
      const flicker = Math.round(Math.sin(s.time * 5 + x) * 0.5 + 0.5);
      px(ctx, x, -4 - flicker, 1, 3 + flicker, level >= 6 ? GOLD_HI : CORAL);
      px(ctx, x - 1, -2, 3, 1, CORAL_LIGHT);
      glowIn(ctx, x, -3, 3 + Math.floor(level / 2), CORAL, 0.35 + s.fire * 0.25, TOWER_BOX);
    }
  }

  drawSails(ctx, hubX, hubY, s.time, level, s.fire);

  if (lit) {
    glowIn(ctx, hubX, hubY, 2 + Math.floor(level / 2) + Math.round(s.fire * 2), CORAL_LIGHT, 0.42 + s.fire * 0.45, TOWER_BOX);
  }

  if (level >= 5) {
    const count = level >= 6 ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const angle = s.time * 0.9 + i * Math.PI * 2 / count;
      const x = hubX + Math.round(Math.cos(angle) * 15);
      const y = hubY + Math.round(Math.sin(angle) * 15);
      px(ctx, x, y, i % 2 === 0 ? 2 : 1, 1, i % 3 === 0 ? CORAL_LIGHT : GOLD_HI);
    }
  }

  if (s.fire > 0.08 && lit) {
    const mx = Math.max(-15, Math.min(15, Math.round(hubX + ax * (6 + s.fire * 4))));
    const my = Math.max(-49, Math.min(-17, Math.round(hubY + ay * (6 + s.fire * 4))));
    const ray = 1 + Math.round(s.fire * 2);
    px(ctx, mx - ray, my, ray * 2 + 1, 1, CORAL_LIGHT);
    px(ctx, mx, my - ray, 1, ray * 2 + 1, CREAM);
    glowIn(ctx, mx, my, 3 + Math.round(s.fire * 3), CORAL, 0.45 + s.fire * 0.45, TOWER_BOX);
  }

  px(ctx, -16, 4, 5, 2, INK);
  px(ctx, -15, 3, 4, 2, stoneLit);
  px(ctx, -15, 3, 3, 1, stoneHi);
  px(ctx, 11, 4, 5, 2, INK);
  px(ctx, 11, 3, 4, 2, stoneShadow);
  px(ctx, 11, 3, 3, 1, stoneBase);
  for (const x of [-9, 8]) {
    px(ctx, x, 3, 1, 2, GOLD_SHADOW);
    px(ctx, x + 1, 2, 1, 3, GOLD);
    px(ctx, x + 2, 3, 1, 2, GOLD_SHADOW);
  }

  ctx.restore();
}

function drawSatellite(ctx: Ctx, s: SatelliteState): void {
  const recoil = Math.round(s.fire);
  const phase = s.seed * Math.PI * 2;
  const angle = s.time * (1.1 + rnd(s.seed, 1) * 0.5) + phase - s.fire * 0.15;
  ctx.save();
  ctx.translate(0, recoil);

  px(ctx, -6, 1, 13, 2, INK);
  px(ctx, -5, 1, 11, 1, STONE_HI);
  px(ctx, -5, 2, 11, 1, STONE_SHADOW);
  for (let y = -6; y <= 0; y++) {
    const half = 2 + Math.floor((y + 6) / 4);
    px(ctx, -half, y, half * 2, 1, INK);
    px(ctx, -half + 1, y, Math.max(1, half - 1), 1, STONE_LIT);
    px(ctx, 1, y, Math.max(1, half - 1), 1, STONE_SHADOW);
  }
  for (let y = -10; y <= -6; y++) {
    const half = 1 + Math.floor((y + 10) * 0.8);
    px(ctx, -half, y, half * 2 + 1, 1, INK);
    if (half > 1) {
      px(ctx, -half + 1, y, half - 1, 1, ROOF_HI);
      px(ctx, 1, y, half - 1, 1, ROOF_SHADOW);
    }
    px(ctx, 0, y, 1, 1, ROOF_BASE);
  }
  px(ctx, -5, -6, 11, 1, INK);
  px(ctx, -4, -6, 8, 1, ROOF_BASE);

  for (let i = 0; i < 4; i++) {
    const a = angle + i * Math.PI / 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    line(ctx, ux, -10 + uy, ux * 4, -10 + uy * 4, INK, 3);
    line(ctx, ux * 2, -10 + uy * 2, ux * 4, -10 + uy * 4, WOOD_HI, 1);
    const bx = Math.round(ux * 4);
    const by = Math.round(-10 + uy * 4);
    px(ctx, bx - 1, by - 1, 3, 3, INK);
    px(ctx, bx, by, 2, 2, i % 2 === 0 ? CORAL : GOLD);
    if (s.fire > 0.25) px(ctx, bx, by, 1, 1, CREAM);
  }
  px(ctx, -2, -12, 5, 5, INK);
  px(ctx, -1, -11, 3, 3, ROOF_BASE);
  px(ctx, -1, -11, 2, 2, s.fire > 0.2 ? CREAM : CORAL_LIGHT);
  px(ctx, 0, -10, 1, 1, CORAL);
  glowIn(ctx, 0, -10, 4 + Math.round(s.fire * 3), CORAL, 0.38 + s.fire * 0.5, SATELLITE_BOX);

  if (s.selected) {
    glowIn(ctx, 0, 0, 3, CORAL, 0.3, SATELLITE_BOX);
    px(ctx, -4, 0, 2, 1, CORAL_LIGHT);
    px(ctx, 3, 0, 2, 1, CORAL_LIGHT);
  }
  ctx.restore();
}

function fallLeaves(ctx: Ctx, s: PropState, count: number): void {
  for (let i = 0; i < count; i++) {
    const life = (s.time * 0.18 + s.seed + i * 0.47) % 1;
    const x = Math.round(Math.sin(s.time * 1.2 + s.seed * 20 + i * 2.3) * 6);
    const y = Math.round(-24 + life * 24);
    px(ctx, x, y, i % 2 === 0 ? 2 : 1, 1, i % 3 === 0 ? CORAL : GOLD_HI);
  }
}

function oak(ctx: Ctx, s: PropState): void {
  line(ctx, 0, 1, -1, -16, INK, 4);
  line(ctx, 0, 1, -1, -16, WOOD_DARK, 3);
  line(ctx, -1, 1, -2, -15, WOOD_HI, 1);
  line(ctx, -1, -11, -5, -16, INK, 3);
  line(ctx, -1, -11, -5, -16, WOOD, 1);
  line(ctx, 0, -13, 5, -18, INK, 3);
  line(ctx, 0, -13, 5, -18, WOOD, 1);
  blob(ctx, -3, -18, 4, 5, GOLD, GOLD_SHADOW, GOLD_DEEP);
  blob(ctx, 3, -18, 4, 5, GOLD, GOLD_SHADOW, GOLD_DEEP);
  blob(ctx, 0, -22, 4, 4, GOLD_HI, GOLD, GOLD_SHADOW);
  blob(ctx, -4, -13, 4, 4, GOLD_HI, GOLD, GOLD_SHADOW);
  blob(ctx, 3, -13, 4, 4, GOLD, GOLD_SHADOW, GOLD_DEEP);
  blob(ctx, 0, -16, 5, 5, GOLD_HI, GOLD, GOLD_SHADOW);
  for (let i = 0; i < 18; i++) {
    const x = Math.floor((rnd(s.seed, i + 30) - 0.5) * 14);
    const y = Math.floor(-24 + rnd(s.seed, i + 60) * 15);
    px(ctx, x, y, 1, 1, i % 6 === 0 ? CORAL : i % 3 === 0 ? GOLD_HI : GOLD);
  }
  line(ctx, -1, 0, -4, 1, INK, 3);
  line(ctx, 0, 0, 4, 1, INK, 3);
  fallLeaves(ctx, s, 2);
}

function poplar(ctx: Ctx, s: PropState): void {
  line(ctx, 0, 1, 0, -23, INK, 4);
  line(ctx, 0, 1, 0, -23, WOOD_DARK, 2);
  line(ctx, -1, 0, -1, -21, WOOD_HI, 1);
  blob(ctx, 0, -22, 3, 4, GOLD_HI, GOLD, GOLD_SHADOW);
  blob(ctx, -2, -18, 3, 5, GOLD_HI, GOLD, GOLD_SHADOW);
  blob(ctx, 2, -17, 3, 5, GOLD, GOLD_SHADOW, GOLD_DEEP);
  blob(ctx, 0, -12, 4, 4, GOLD_HI, GOLD, GOLD_SHADOW);
  for (let i = 0; i < 12; i++) {
    const x = Math.floor((rnd(s.seed, i + 12) - 0.5) * 9);
    const y = Math.floor(-24 + rnd(s.seed, i + 42) * 15);
    px(ctx, x, y, 1, 1, i % 5 === 0 ? CORAL_LIGHT : i % 2 === 0 ? GOLD_HI : GOLD);
  }
  line(ctx, 0, 0, -3, 1, INK, 2);
  line(ctx, 0, 0, 3, 1, INK, 2);
  fallLeaves(ctx, s, 3);
}

function larch(ctx: Ctx, s: PropState): void {
  line(ctx, 0, 1, 0, -24, INK, 3);
  line(ctx, 0, 1, 0, -24, WOOD_DARK, 2);
  line(ctx, -1, 0, -1, -23, WOOD_HI, 1);
  for (let y = -25; y <= -8; y++) {
    const row = y + 25;
    const tier = Math.floor(row / 5);
    if (row > 0 && row % 5 === 0) continue;
    const half = Math.min(7, 1 + Math.floor(row * 0.32));
    px(ctx, -half, y, half * 2 + 1, 1, INK);
    if (half > 1) {
      px(ctx, -half + 1, y, half - 1, 1, tier % 2 === 0 ? GOLD_HI : GOLD);
      px(ctx, 1, y, half - 1, 1, tier % 2 === 0 ? GOLD_SHADOW : GOLD_DEEP);
    }
    px(ctx, 0, y, 1, 1, GOLD);
    if (row % 5 === 4 && half < 7) {
      px(ctx, -half - 1, y + 1, 1, 1, GOLD_SHADOW);
      px(ctx, half + 1, y + 1, 1, 1, GOLD_DEEP);
    }
  }
  for (let i = 0; i < 10; i++) {
    const y = -23 + Math.floor(rnd(s.seed, i + 4) * 14);
    const half = Math.min(6, 1 + Math.floor((y + 25) * 0.32));
    const x = Math.floor((rnd(s.seed, i + 24) - 0.5) * half * 2);
    px(ctx, x, y, 1, 1, i % 4 === 0 ? CORAL : GOLD_HI);
  }
  line(ctx, 0, 0, -4, 1, INK, 2);
  line(ctx, 0, 0, 4, 1, INK, 2);
  fallLeaves(ctx, s, 2);
}

function bush(ctx: Ctx, s: PropState): void {
  line(ctx, 0, 1, 0, -6, INK, 3);
  line(ctx, 0, 1, 0, -6, WOOD, 1);
  blob(ctx, -3, -4, 3, 3, GOLD_HI, GOLD, GOLD_SHADOW);
  blob(ctx, 3, -4, 3, 3, GOLD, GOLD_SHADOW, GOLD_DEEP);
  blob(ctx, 0, -7, 3, 3, GOLD_HI, GOLD, GOLD_SHADOW);
  for (let i = 0; i < 7; i++) {
    const x = Math.floor((rnd(s.seed, i + 3) - 0.5) * 10);
    const y = -8 + Math.floor(rnd(s.seed, i + 13) * 7);
    px(ctx, x, y, 1, 1, i % 3 === 0 ? CORAL : GOLD_HI);
  }
  px(ctx, -5, 1, 2, 1, GOLD_SHADOW);
  px(ctx, 4, 1, 2, 1, GOLD);
}

function stump(ctx: Ctx, s: PropState): void {
  line(ctx, -3, 0, -5, 1, INK, 3);
  line(ctx, 3, 0, 5, 1, INK, 3);
  px(ctx, -5, -7, 10, 8, INK);
  px(ctx, -4, -6, 8, 6, WOOD_DARK);
  px(ctx, -4, -6, 3, 6, WOOD);
  px(ctx, -3, -6, 1, 6, WOOD_HI);
  px(ctx, 2, -5, 1, 5, STONE_DEEP);
  px(ctx, -4, -9, 8, 1, INK);
  px(ctx, -5, -8, 10, 2, INK);
  px(ctx, -4, -8, 8, 1, GOLD_SHADOW);
  px(ctx, -3, -8, 6, 1, WOOD_HI);
  px(ctx, -2, -8, 4, 1, GOLD);
  px(ctx, -1, -8, 2, 1, GOLD_HI);
  px(ctx, 3, -4, 3, 2, INK);
  px(ctx, 3, -4, 2, 1, CORAL);
  if (rnd(s.seed, 8) > 0.45) {
    sprite(ctx, LEAF, { k: INK, h: GOLD_HI }, -4, -3);
  }
}

function boulder(ctx: Ctx, s: PropState): void {
  blob(ctx, 0, -3, 5, 3, STONE_HI, STONE_BASE, STONE_SHADOW);
  blob(ctx, 4, -1, 2, 1, STONE_LIT, STONE_BASE, STONE_SHADOW);
  px(ctx, -2, -5, 3, 1, GOLD);
  px(ctx, 1, -5, 2, 1, GOLD_HI);
  px(ctx, -4, 0, 2, 1, CORAL_DARK);
  if (rnd(s.seed, 4) > 0.5) px(ctx, 3, -4, 1, 1, CORAL);
}

function drawProp(ctx: Ctx, s: PropState): void {
  const variant = Math.floor(rnd(s.seed, 0) * 4);
  if (s.size === 0) {
    const tree = Math.floor(rnd(s.seed, 1) * 3);
    if (tree === 0) oak(ctx, s);
    else if (tree === 1) poplar(ctx, s);
    else larch(ctx, s);
    return;
  }
  if (s.size === 1) {
    if (variant === 0 || variant === 1) bush(ctx, s);
    else if (variant === 2) stump(ctx, s);
    else boulder(ctx, s);
    return;
  }
  if (variant === 0) {
    for (let i = 0; i < 5; i++) {
      const x = -3 + i;
      const h = 2 + Math.floor(rnd(s.seed, i + 2) * 3);
      const sway = Math.round(Math.sin(s.time * 1.8 + s.seed * 10 + i) * 0.8);
      line(ctx, x, 1, x + sway, 1 - h, i % 2 === 0 ? GOLD_SHADOW : '#7d8148', 1);
      px(ctx, x + sway, -h, 1, 1, GOLD_HI);
    }
  } else if (variant === 1) {
    sprite(ctx, LEAF, { k: INK, h: GOLD }, -3, -3);
    sprite(ctx, LEAF, { k: INK, h: CORAL }, 0, -1);
    sprite(ctx, LEAF, { k: INK, h: GOLD_HI }, 2, -3);
    px(ctx, -1, 1, 2, 1, GOLD_SHADOW);
  } else if (variant === 2) {
    blob(ctx, -2, -1, 2, 1, STONE_HI, STONE_BASE, STONE_SHADOW);
    blob(ctx, 2, 0, 2, 1, STONE_LIT, STONE_BASE, STONE_SHADOW);
    px(ctx, -1, -2, 1, 1, GOLD);
  } else {
    px(ctx, 0, -1, 1, 3, GOLD_SHADOW);
    px(ctx, -2, 0, 2, 1, GOLD);
    px(ctx, 1, 0, 2, 1, GOLD_SHADOW);
    sprite(ctx, FLOWER, { k: INK, b: CORAL, r: CORAL_LIGHT, w: GOLD_HI }, -2, -4);
    if (Math.sin(s.time * 2 + s.seed * 9) > 0.75) {
      glowIn(ctx, 0, -2, 2, CORAL, 0.25, PROP_BOXES[2]);
    }
  }
}

function drawShot(ctx: Ctx, s: ShotState): void {
  const dx = s.x1 - s.x0;
  const dy = s.y1 - s.y0;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const nx = -uy;
  const ny = ux;
  const flight = Math.min(1, s.t * 1.18);
  const hx = s.x0 + dx * flight;
  const hy = s.y0 + dy * flight;

  ctx.save();
  for (let stream = 0; stream < 3; stream++) {
    ctx.globalAlpha = Math.max(0.12, 1 - s.t * 0.55) * (1 - stream * 0.18);
    const reach = length * flight;
    for (let d = 0; d <= reach; d += 2) {
      const f = d / length;
      const envelope = Math.sin(f * Math.PI);
      const wave = Math.sin(d * 0.32 - s.time * 20 + stream * 2.1) * (1.2 + stream * 0.8) * envelope;
      const offset = wave + (stream - 1) * 1.8;
      px(ctx, s.x0 + ux * d + nx * offset, s.y0 + uy * d + ny * offset, d > reach - 5 ? 2 : 1, 1,
        stream === 0 ? CORAL_LIGHT : stream === 1 ? CORAL : GOLD);
    }
  }

  ctx.globalAlpha = Math.max(0, 1 - s.t * 0.7);
  for (let k = -4; k <= 4; k++) {
    const back = (4 - Math.abs(k)) * 0.8;
    const x = hx + nx * k - ux * back;
    const y = hy + ny * k - uy * back;
    px(ctx, x, y, Math.abs(k) < 2 ? 2 : 1, 1, Math.abs(k) < 2 ? CREAM : Math.abs(k) < 4 ? CORAL_LIGHT : CORAL);
  }
  for (let i = 0; i < 5; i++) {
    const back = 3 + i * 2.2;
    const side = Math.sin(s.time * 12 + i * 2.4) * (2 + i * 0.55);
    const x = hx - ux * back + nx * side;
    const y = hy - uy * back + ny * side;
    px(ctx, x, y, i % 2 === 0 ? 2 : 1, 1, i % 3 === 0 ? CORAL : GOLD_HI);
  }
  ctx.globalAlpha = 1;
  glow(ctx, hx, hy, 4, CORAL, Math.max(0, 0.42 - s.t * 0.25));

  if (s.t > 0.72) {
    const k = Math.min(1, (s.t - 0.72) / 0.28);
    const radius = 2 + k * 7;
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6 + k * 0.35;
      const x = s.x1 + Math.cos(angle) * radius;
      const y = s.y1 + Math.sin(angle) * radius * 0.65;
      px(ctx, x, y, i % 4 === 0 ? 2 : 1, 1, i % 3 === 0 ? GOLD_HI : i % 2 === 0 ? CORAL_LIGHT : CORAL);
    }
    for (let i = 0; i < 4; i++) {
      const side = (i - 1.5) * 2 + Math.sin(s.time * 10 + i) * 2;
      const back = k * (5 + i * 2);
      px(ctx, s.x1 - ux * back + nx * side, s.y1 - uy * back + ny * side, 2, 1, i % 2 === 0 ? GOLD : CORAL_LIGHT);
    }
    ctx.globalAlpha = 1;
    glow(ctx, s.x1, s.y1, 3 + Math.round(k * 4), CORAL, (1 - k) * 0.55);
  }
  ctx.restore();
}

const territory: Territory = {
  name: 'Mistral',
  color: CORAL,
  ability: 'Autumn Gale',
  description: 'Blows the leading virus back along the road, keeping it in range longer.',
  damage: 12,
  interval: 1.2,
  effect: 'gust',
  biome: {
    ground: ['#59613d', '#7d8148', '#a8a55a'],
    cliff: ['#3d3538', '#6f5c52', '#a38363'],
    speck: '#ffcf5a',
  },
  drawTower,
  drawSatellite,
  drawProp,
  drawShot,
};

export default territory;
