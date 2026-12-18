// Everything on the board that is not terrain and not owned by a territory: enemies, the portal, cyan crystals,
// default projectiles, impact bursts, gulls.

import { INK, glow, px, rnd, sprite, type Ctx } from '../territory';

// ---------------------------------------------------------------------------------------------------------------
// Pixel primitives

export function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string): void {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const ex = Math.round(x1);
  const ey = Math.round(y1);
  const dx = Math.abs(ex - x);
  const dy = -Math.abs(ey - y);
  const sx = x < ex ? 1 : -1;
  const sy = y < ey ? 1 : -1;
  let err = dx + dy;
  ctx.fillStyle = color;
  for (let guard = 0; guard < 1200; guard++) {
    ctx.fillRect(x, y, 1, 1);
    if (x === ex && y === ey) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

/** Filled pixel ellipse. */
export function disc(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string): void {
  ctx.fillStyle = color;
  const x = Math.round(cx);
  const y = Math.round(cy);
  const r = Math.max(0, Math.round(ry));
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5)))));
    ctx.fillRect(x - half, y + dy, half * 2 + 1, 1);
  }
}

/** Dotted pixel ellipse outline. `gap` skips pixels for a dashed look, `phase` marches the dashes. */
export function ring(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, gap = 0, phase = 0): void {
  ctx.fillStyle = color;
  const steps = Math.max(8, Math.round((rx + ry) * 3.2));
  let lastX = NaN;
  let lastY = NaN;
  for (let i = 0; i < steps; i++) {
    if (gap > 0 && Math.floor(i + phase) % (gap * 2) >= gap) continue;
    const a = (i / steps) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * rx);
    const y = Math.round(cy + Math.sin(a) * ry);
    if (x === lastX && y === lastY) continue;
    ctx.fillRect(x, y, 1, 1);
    lastX = x;
    lastY = y;
  }
}

function bake(art: readonly string[], palette: Record<string, string>): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = art[0]!.length;
  c.height = art.length;
  sprite(c.getContext('2d')!, art, palette, 0, 0);
  return c;
}

/** A one-colour copy of a sprite, grown by one pixel in every direction when `grow` is set. */
function silhouette(src: HTMLCanvasElement, color: string, grow: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width + 2;
  c.height = src.height + 2;
  const g = c.getContext('2d')!;
  if (grow) for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]] as const) g.drawImage(src, dx, dy);
  else g.drawImage(src, 1, 1);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---------------------------------------------------------------------------------------------------------------
// Enemies

const VIRUS_A = [
  '......k......',
  '......s......',
  '..k..ooo..k..',
  '...soHhRos...',
  '...oHhRRRo...',
  '..ohRRRRRro..',
  'ksoRWKRWKrosk',
  '..oRRRRRrro..',
  '...oRRrrro...',
  '...sorrros...',
  '..k..ooo..k..',
  '......s......',
  '......k......',
];

const VIRUS_B = [
  '.............',
  '.k....k....k.',
  '..s..ooo..s..',
  '...soHhRos...',
  '...oHhRRRo...',
  '..ohRRRRRro..',
  '.koRWKRWKrok.',
  '..oRRRRRrro..',
  '...oRRrrro...',
  '...sorrros...',
  '..s..ooo..s..',
  '.k....k....k.',
  '.............',
];

const VIRUS_PAL = {
  o: '#3a0a18', R: '#e5383b', r: '#a61e2e', H: '#ffc0ad', h: '#ff7361', s: '#8f1d2c', k: '#ff5a4a', W: '#fff2e0',
  K: '#2a0612',
};

const DART_A = [
  '....oooo..',
  '..ooPPHPo.',
  '.opPPPHWKo',
  'opPPPPPPPo',
  '.opPPPPWKo',
  '..ooPPPPo.',
  '....oooo..',
];

const DART_PAL = { o: '#4a0a2e', P: '#ff4fa3', p: '#c2206f', H: '#ffc8e4', W: '#ffffff', K: '#33061f' };

const TANK_A = [
  '....ooooo....',
  '..ooHLLMMoo..',
  '.oHLLMMMMMdo.',
  'oHLMMMMMMMMdo',
  'oLMMMMMMMMdDo',
  'oKKYYKKKYYKKo',
  'oLMMMMMMMMdDo',
  'oMMdMMMMdMdDo',
  '.oMddddddDDo.',
  '..oooooooo...',
  '..o..o..o....',
];

const TANK_B = [...TANK_A.slice(0, 10), '...o..o..o...'];

const TANK_PAL = {
  o: '#1c1033', M: '#8b5cf6', L: '#b79bff', H: '#e9e0ff', d: '#5b34b8', D: '#3a1f7a', K: '#1a0f33', Y: '#ffe14a',
};

interface EnemyArt {
  frames: HTMLCanvasElement[];
  flash: HTMLCanvasElement[];
  /** Vertical lift of the sprite centre above its ground point. */
  lift: number;
}

export interface Actors {
  enemy(ctx: Ctx, kind: number, x: number, y: number, o: EnemyLook): void;
}

export interface EnemyLook {
  time: number;
  id: number;
  hp: number;
  chilled?: boolean;
  burning?: boolean;
  /** Direction of travel, x component, for facing. */
  dx: number;
  dy: number;
  /** 0..1, 1 right after losing health. */
  hurt: number;
}

export function enemyLift(kind:number,id:number,time:number){
  return kind===2?6:(kind===1?6:7)-Math.round(Math.sin(time*(kind===1?11:5)+id*.37*9))
}

export function createActors(): Actors {
  const make = (arts: string[][], pal: Record<string, string>, lift: number): EnemyArt => {
    const frames = arts.map((a) => bake(a, pal));
    return {
      frames,
      flash: frames.map((f) => silhouette(f, '#ffffff', false)),
      lift,
    };
  };
  const arts: EnemyArt[] = [
    make([VIRUS_A, VIRUS_B], VIRUS_PAL, 7),
    make([DART_A], DART_PAL, 6),
    make([TANK_A, TANK_B], TANK_PAL, 6),
  ];

  function enemy(ctx: Ctx, kind: number, x: number, y: number, o: EnemyLook): void {
    const art = arts[kind] ?? arts[0]!;
    const phase = o.id * 0.37;
    const rate = kind === 1 ? 9 : kind === 2 ? 3.2 : 4.2;
    const frame = art.frames.length > 1 ? Math.floor(o.time * rate + phase) % art.frames.length : 0;
    const img = art.frames[frame]!;
    const left = Math.round(x - img.width / 2);
    const top = Math.round(y - enemyLift(kind,o.id,o.time) - img.height / 2);
    const flip = kind !== 0 && o.dx < -0.12;

    if (kind === 1) {
      // Speed streaks and a whipping tail behind the dart.
      const bx = Math.round(x - o.dx * 6);
      const by = Math.round(y - enemyLift(kind,o.id,o.time) - o.dy * 4);
      for (let j = 1; j <= 3; j++) {
        const wag = Math.round(Math.sin(o.time * 22 + phase * 5 + j * 1.3) * 1.2);
        px(ctx, bx - o.dx * j * 2 - o.dy * wag, by - o.dy * j * 2 + o.dx * wag, 1, 1, j === 3 ? '#c2206f' : '#ff8cc6');
      }
    }

    ctx.save();
    if (flip) {
      ctx.translate(left * 2 + img.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(img, left, top);
    if (o.hurt > 0) {
      ctx.globalAlpha = Math.min(1, o.hurt * 1.2);
      ctx.drawImage(art.flash[frame]!, left - 1, top - 1);
    }
    ctx.restore();

    if (o.chilled) {
      // A low band of blue ice follows chilled viruses.
      px(ctx, x - 5, y - 2, 11, 3, '#16669c');
      for (let i = -4; i <= 4; i += 2) {
        const h = 2 + (i % 4 === 0 ? 2 : 0);
        px(ctx, x + i, y - h, 2, h, '#69dcff');
        px(ctx, x + i, y - h, 1, 1, '#eaffff');
      }
    }
    if (o.burning) {
      for (let i = 0; i < 3; i++) {
        const rise = (o.time * 2.8 + phase + i * 0.37) % 1;
        const sx = x + (i - 1) * 4;
        const sy = y - 2 - rise * 9;
        px(ctx, sx, sy, 2, 3, '#ff397f');
        px(ctx, sx, sy + 1, 1, 2, '#ffdc63');
      }
    }
    if (o.hp < 0.995) {
      const w = kind === 2 ? 11 : 9;
      const bx = Math.round(x - w / 2);
      const by = top - 4;
      px(ctx, bx - 1, by - 1, w + 2, 3, INK);
      const fill = Math.max(1, Math.round(w * Math.max(0, o.hp)));
      px(ctx, bx, by, fill, 1, o.hp > 0.55 ? '#8dff6e' : o.hp > 0.28 ? '#ffd84a' : '#ff5a4a');
    }
  }

  return { enemy };
}

// ---------------------------------------------------------------------------------------------------------------
// Portal: a broken stone arch with a rift boiling inside. Origin = centre of the road under the arch.

const RIFT = ['#3b1466', '#7a22c9', '#d14bff', '#ff9df2'];

export function drawPortalBack(ctx: Ctx, time: number): void {
  // Rift first, so bugs walking out are drawn over it and under the arch.
  for (let y = -22; y <= -2; y++) {
    const half = y < -16 ? Math.round(Math.sqrt(Math.max(0, 36 - (y + 16) * (y + 16))) * 1.0) : 6;
    for (let x = -half; x <= half; x++) {
      const a = Math.atan2(y + 12, x);
      const r = Math.hypot(x, (y + 12) * 0.8);
      const v = Math.sin(a * 2 + r * 0.9 - time * 3.4) + Math.sin(r * 1.7 + time * 2.1) * 0.5;
      if (v < -0.55 && ((x + y) & 1) === 0) continue;
      const tone = v > 1.05 ? 3 : v > 0.45 ? 2 : v > -0.3 ? 1 : 0;
      px(ctx, x, y, 1, 1, RIFT[tone]!);
    }
  }
  glow(ctx, 0, -12, 9, '#d14bff', 0.35 + 0.15 * Math.sin(time * 2.3));
}

const ARCH = [
  '......ooooooooooo......',
  '....ooLLLLlllllddoo....',
  '...oLLLllooooolldddo...',
  '..oLLlloo.....oolddDo..',
  '..oLlloo.......oolDDo..',
  '.oLLlo...........odDDo.',
  '.oLllo...........odDDo.',
  '.oLllo...........oldDo.',
  '.oLllo...........oldDo.',
  '.oLLlo...........odDDo.',
  '.oLldo...........oldDo.',
  '.oLllo...........oldDo.',
  '.oLllo...........odDDo.',
  '.oLLlo...........oldDo.',
  '.oLllo...........oldDo.',
  '.oLldo...........odDDo.',
  '.oLllo...........oldDo.',
  '.oLllo...........oldDo.',
  'oLLlldo.........oLlddDo',
  'oLlllDo.........oLldDDo',
  'ooooooo.........ooooooo',
];

const ARCH_PAL = { o: INK, L: '#a9a2b8', l: '#77708a', d: '#514a66', D: '#352f49' };

export function drawPortalFront(ctx: Ctx, time: number): void {
  sprite(ctx, ARCH, ARCH_PAL, -11, -21);
  // Runes that crawl up the pillars.
  for (let j = 0; j < 4; j++) {
    const on = (Math.floor(time * 3) + j) % 4 === 0;
    px(ctx, -8, -16 + j * 4, 1, 2, on ? '#ff9df2' : '#7a22c9');
    px(ctx, 8, -14 + j * 4, 1, 2, on ? '#d14bff' : '#57189a');
  }
  px(ctx, -1, -21, 3, 2, Math.sin(time * 3) > 0 ? '#ff9df2' : '#d14bff');
  // Motes torn loose from the rift.
  for (let j = 0; j < 4; j++) {
    const life = (time * 0.6 + j * 0.25) % 1;
    const mx = Math.round(Math.sin(j * 2.4 + time * 0.8) * 7);
    px(ctx, mx, Math.round(-8 - life * 18), 1, 1, life < 0.5 ? '#ff9df2' : '#7a22c9');
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Cyan crystals

const CRYSTAL_BIG = [
  '......o......',
  '.....oWo.....',
  '.....oWBo....',
  '....oWCBo....',
  '....oWCBo.o..',
  '.o..oWCBDoBo.',
  'oWo.oCCBDoCBo',
  'oWBooCCBDoCDo',
  'oCBDoCCBDoCDo',
  'oCBDoCBBDoBDo',
  '.oBDoCBBDDBDo',
  '.oBDDCBBDDDo.',
  '..ooDDBBDDo..',
  '....oooooo...',
];

const CRYSTAL_SMALL = [
  '..o..',
  '.oWo.',
  '.oCBo',
  'oWCBo',
  'oCBDo',
  'oCBDo',
  '.ooo.',
];

const CRYSTAL_PAL = { o: '#0b2a4a', W: '#f2ffff', C: '#93fbff', B: '#22d3ee', D: '#0e7fa8' };

/** Origin = where the cluster meets the ground. */
export function drawCrystal(ctx: Ctx, time: number, seed: number, big: boolean): void {
  const art = big ? CRYSTAL_BIG : CRYSTAL_SMALL;
  const w = art[0]!.length;
  const h = art.length;
  sprite(ctx, art, CRYSTAL_PAL, -Math.floor(w / 2), -h + 1);
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.6 + seed * 30);
  glow(ctx, 0, -h * 0.55, big ? 9 : 5, '#22d3ee', 0.3 + pulse * 0.4);
  // A facet that catches the light.
  const tick = Math.floor(time * 2.5 + seed * 40);
  const fx = Math.round((rnd(seed, tick) - 0.5) * (w - 4));
  const fy = Math.round(-2 - rnd(seed, tick + 99) * (h - 4));
  const twinkle = (time * 2.5 + seed * 40) % 1;
  if (twinkle < 0.5) {
    px(ctx, fx, fy, 1, 1, '#ffffff');
    if (twinkle < 0.25 && big) {
      px(ctx, fx - 1, fy, 3, 1, '#d8ffff');
      px(ctx, fx, fy - 1, 1, 3, '#d8ffff');
    }
  }
  // Motes drifting up.
  const n = big ? 3 : 1;
  for (let j = 0; j < n; j++) {
    const life = (time * 0.35 + seed * 7 + j / n) % 1;
    const mx = Math.round(Math.sin(seed * 50 + j * 2.1 + life * 5) * (w * 0.4));
    ctx.globalAlpha = life < 0.7 ? 1 : (1 - life) / 0.3;
    px(ctx, mx, Math.round(-h * 0.5 - life * 14), 1, 1, life < 0.4 ? '#e8ffff' : '#5ee8ff');
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Projectiles and impacts

/** Impact puff at a ground point. age runs 0..0.5. */
export function drawBurst(ctx: Ctx, x: number, y: number, age: number, color: string, seed: number): void {
  const f = Math.max(0, Math.min(1, age / 0.5));
  ctx.save();
  if (f < 0.22) {
    disc(ctx, x, y - 4, 3 + f * 10, 2 + f * 7, '#ffffff');
    glow(ctx, x, y - 4, 8, color, 1);
  }
  ctx.globalAlpha = 1 - f * f;
  const r = 3 + f * 11;
  ring(ctx, x, y, r, r * 0.55, color);
  if (f < 0.6) ring(ctx, x, y, r - 1, (r - 1) * 0.55, '#ffffff', 2, seed * 10);
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2 + seed * 6;
    const d = f * (9 + rnd(seed, j) * 8);
    const sx = x + Math.cos(a) * d;
    const sy = y - 4 + Math.sin(a) * d * 0.6 - Math.sin(f * Math.PI) * (4 + rnd(seed, j + 20) * 7);
    px(ctx, sx, sy, f < 0.5 ? 2 : 1, f < 0.5 ? 2 : 1, j % 3 === 0 ? '#ffffff' : color);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------
// Gulls

export function drawGulls(ctx: Ctx, time: number, w: number, h: number): void {
  for (let j = 0; j < 4; j++) {
    const speed = 7 + j * 2.5;
    const span = w + 60;
    const dir = j % 2 === 0 ? 1 : -1;
    const along = ((time * speed + j * 173) % span + span) % span;
    const x = Math.round(dir > 0 ? along - 30 : w + 30 - along);
    const y = Math.round(h * (0.2 + 0.2 * j) + Math.sin(time * 0.5 + j * 2) * 9 + (j === 3 ? -40 : 0));
    const flap = Math.floor(time * 3.5 + j * 0.7) % 4;
    ctx.globalAlpha = 0.22;
    px(ctx, x - 1, y + 16, 3, 1, '#02040c');
    ctx.globalAlpha = 1;
    const wing = '#eef3fa';
    const tip = '#aab6c8';
    if (flap === 0) {
      px(ctx, x - 3, y - 1, 1, 1, tip); px(ctx, x - 2, y, 2, 1, wing); px(ctx, x, y + 1, 1, 1, wing);
      px(ctx, x + 1, y, 2, 1, wing); px(ctx, x + 3, y - 1, 1, 1, tip);
    } else if (flap === 2) {
      px(ctx, x - 3, y + 1, 1, 1, tip); px(ctx, x - 2, y, 2, 1, wing); px(ctx, x, y, 1, 1, wing);
      px(ctx, x + 1, y, 2, 1, wing); px(ctx, x + 3, y + 1, 1, 1, tip);
    } else {
      px(ctx, x - 3, y, 1, 1, tip); px(ctx, x - 2, y, 2, 1, wing); px(ctx, x, y + 1, 1, 1, '#ffffff');
      px(ctx, x + 1, y, 2, 1, wing); px(ctx, x + 3, y, 1, 1, tip);
    }
  }
}
