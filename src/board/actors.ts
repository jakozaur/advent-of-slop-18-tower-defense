// Everything on the board that is not terrain and not owned by a territory: enemies, the portal, cyan crystals,
// default projectiles, impact bursts, gulls.

import { INK, glow, px, rnd, sprite, type Ctx, type Effect, type ShotState } from '../territory';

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
  halo: HTMLCanvasElement[];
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
  lap: number;
  chilled?: boolean;
  burning?: boolean;
  /** Direction of travel, x component, for facing. */
  dx: number;
  dy: number;
  /** 0..1, 1 right after losing health. */
  hurt: number;
}

export function createActors(): Actors {
  const make = (arts: string[][], pal: Record<string, string>, lift: number): EnemyArt => {
    const frames = arts.map((a) => bake(a, pal));
    return {
      frames,
      halo: frames.map((f) => silhouette(f, '#fff6c2', true)),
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
    const bob = kind === 2 ? 0 : Math.round(Math.sin(o.time * (kind === 1 ? 11 : 5) + phase * 9) * 1);
    const left = Math.round(x - img.width / 2);
    const top = Math.round(y - art.lift - img.height / 2 + bob);
    const flip = kind !== 0 && o.dx < -0.12;

    if (kind === 1) {
      // Speed streaks and a whipping tail behind the dart.
      const bx = Math.round(x - o.dx * 6);
      const by = Math.round(y - art.lift - o.dy * 4 + bob);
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
    if (o.lap >= 2) {
      // Second lap: the bug is winning. A hot rim that throbs.
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(o.time * 9 + phase);
      ctx.drawImage(art.halo[frame]!, left - 1, top - 1);
      ctx.globalAlpha = 1;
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

function fade(ctx: Ctx, a: number): void {
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
}

/** The board's stock projectile for each effect. `minor` draws the lighter version used by satellites. */
export function drawDefaultShot(ctx: Ctx, effect: Effect | string, color: string, s: ShotState, minor: boolean): void {
  const { x0, y0, x1, y1, t } = s;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.save();
  if (effect === 'splash') {
    const arc = minor ? 9 : 20;
    for (let j = 5; j >= 0; j--) {
      const tt = t - j * 0.05;
      if (tt < 0) continue;
      const x = x0 + dx * tt;
      const y = y0 + dy * tt - Math.sin(tt * Math.PI) * arc;
      if (j === 0) {
        px(ctx, x - 1, y - 1, 3, 3, color);
        px(ctx, x, y, 1, 1, '#ffffff');
        glow(ctx, x, y, minor ? 3 : 5, color, 0.8);
      } else {
        fade(ctx, 1 - j / 6);
        px(ctx, x, y, j < 3 ? 2 : 1, j < 3 ? 2 : 1, color);
      }
    }
  } else if (effect === 'chain') {
    const tick = Math.floor(s.time * 28);
    fade(ctx, 1.25 - t);
    const hops = Math.max(3, Math.round(len / 13));
    let ax = x0;
    let ay = y0;
    for (let j = 1; j <= hops; j++) {
      const f = j / hops;
      const jit = j === hops ? 0 : (rnd(tick + j * 13.7, x1 + y1) - 0.5) * (minor ? 7 : 11);
      const bx = x0 + dx * f + nx * jit;
      const by = y0 + dy * f + ny * jit;
      if (!minor) line(ctx, ax, ay + 1, bx, by + 1, color);
      line(ctx, ax, ay, bx, by, minor ? color : '#ffffff');
      ax = bx;
      ay = by;
    }
    glow(ctx, x1, y1, minor ? 3 : 6, color, 0.9 * (1 - t));
    glow(ctx, x0, y0, 4, color, 0.7 * (1 - t));
  } else if (effect === 'slow') {
    const head = Math.min(1, t * 2.4);
    for (let d = 0; d < len * head; d += 1) {
      const wave = Math.sin(d * 0.55 - s.time * 18) * (minor ? 0.6 : 1.3);
      const on = Math.floor(d + s.time * 40) % 4 < 3;
      if (!on) continue;
      px(ctx, x0 + (dx / len) * d + nx * wave, y0 + (dy / len) * d + ny * wave, 1, 1, d % 5 < 1 ? '#ffffff' : color);
    }
    if (head >= 1) {
      const r = 2 + (t - 0.4) * 9;
      fade(ctx, 1.3 - t);
      ring(ctx, x1, y1 + 3, r, r * 0.55, '#e8fbff');
      px(ctx, x1 - 2, y1, 5, 1, '#ffffff');
      px(ctx, x1, y1 - 2, 1, 5, '#ffffff');
    }
  } else if (effect === 'pierce') {
    const over = minor ? 6 : 18;
    const head = Math.min(1, t * 3.2);
    const tail = Math.max(0, t * 1.6 - 0.5);
    const ex = x0 + (dx / len) * (len + over) * head;
    const ey = y0 + (dy / len) * (len + over) * head;
    const sx = x0 + (dx / len) * (len + over) * tail;
    const sy = y0 + (dy / len) * (len + over) * tail;
    fade(ctx, 1.2 - t * 0.9);
    if (!minor) {
      line(ctx, sx + nx, sy + ny, ex + nx, ey + ny, color);
      line(ctx, sx - nx, sy - ny, ex - nx, ey - ny, color);
    }
    line(ctx, sx, sy, ex, ey, minor ? color : '#ffffff');
    glow(ctx, ex, ey, 4, color, 0.8);
  } else if (effect === 'execute') {
    // A faint sighting line, then a blade dropped on the mark.
    fade(ctx, 0.5 * (1 - t));
    for (let d = 0; d < len; d += 3) px(ctx, x0 + (dx / len) * d, y0 + (dy / len) * d, 1, 1, color);
    const fall = Math.min(1, t * 2.6);
    const top = y1 - 30 + fall * 26;
    fade(ctx, 1.3 - t);
    if (!minor) {
      px(ctx, x1 - 1, top - 9, 3, 9, color);
      px(ctx, x1, top - 12, 1, 12, '#ffffff');
      px(ctx, x1 - 2, top - 10, 5, 1, '#ffffff');
    } else {
      px(ctx, x1, top - 6, 1, 6, color);
    }
    if (fall >= 1) {
      const k = (t - 0.385) / 0.615;
      line(ctx, x1 - 5 - k * 4, y1 + 2, x1 + 5 + k * 4, y1 - 2, '#ffffff');
      line(ctx, x1 - 4 - k * 3, y1 - 3, x1 + 4 + k * 3, y1 + 3, color);
      glow(ctx, x1, y1, 6, color, 1 - k);
    }
  } else if (effect === 'pulse') {
    // Wave fronts rolling out from the muzzle: arcs that widen as they travel.
    const heading = Math.atan2(dy, dx);
    const fronts = minor ? 1 : 3;
    for (let j = 0; j < fronts; j++) {
      const f = t * 1.25 - j * 0.16;
      if (f <= 0.04 || f > 1) continue;
      const r = len * f;
      const spread = 0.5 - f * 0.2;
      fade(ctx, (1.15 - f) * (j === 0 ? 1 : 0.6));
      const steps = Math.max(4, Math.round(r * spread * 2.2));
      for (let i = 0; i <= steps; i++) {
        const a = heading + (i / steps - 0.5) * 2 * spread;
        const x = x0 + Math.cos(a) * r;
        const y = y0 + Math.sin(a) * r;
        px(ctx, x, y, 1, 1, j === 0 && i % 3 !== 1 ? '#ffffff' : color);
        if (j === 0 && !minor) px(ctx, x - Math.cos(a), y - Math.sin(a), 1, 1, color);
      }
    }
    if (t > 0.75) glow(ctx, x1, y1, 5, color, (1 - t) * 3);
  } else if (effect === 'gust') {
    // Ribbons of wind that snake to the target and curl at the tip, with a few leaves caught in them.
    const ribbons = minor ? 1 : 3;
    for (let j = 0; j < ribbons; j++) {
      const head = Math.min(1, t * 1.5 + j * 0.06);
      const tail = Math.max(0, head - 0.42);
      const off = (j - (ribbons - 1) / 2) * 4;
      fade(ctx, 1.1 - t * 0.8);
      for (let d = tail * len; d < head * len; d += 1) {
        const f = d / len;
        const wave = Math.sin(f * 9 + j * 2 - s.time * 14) * 2.2 + off * (1 - f * 0.6);
        px(ctx, x0 + (dx / len) * d + nx * wave, y0 + (dy / len) * d + ny * wave, 1, 1, f > head - 0.1 ? '#ffffff' : j === 1 ? '#f4f7fb' : color);
      }
      const hx = x0 + dx * head + nx * off * 0.4;
      const hy = y0 + dy * head + ny * off * 0.4;
      const curl = s.time * 16 + j * 2;
      px(ctx, hx + Math.cos(curl) * 2, hy + Math.sin(curl) * 2, 1, 1, '#ffffff');
      px(ctx, hx + Math.cos(curl + 2) * 3, hy + Math.sin(curl + 2) * 2, 1, 1, color);
    }
  } else {
    // burn: a rope of fire that licks along the line of sight.
    const n = minor ? 4 : 8;
    for (let j = 0; j < n; j++) {
      const f = t * 1.5 - j * 0.11;
      if (f < 0 || f > 1) continue;
      const jit = (rnd(j * 7.3 + Math.floor(s.time * 20), x0) - 0.5) * 4;
      const x = x0 + dx * f + nx * jit;
      const y = y0 + dy * f + ny * jit - Math.sin(f * Math.PI) * 3;
      const size = j < 2 ? 3 : j < 5 ? 2 : 1;
      px(ctx, x - size / 2, y - size / 2, size, size, j === 0 ? '#fff6d0' : j < 3 ? '#ffd166' : color);
      if (j === 0) glow(ctx, x, y, 4, color, 0.8);
    }
  }
  ctx.restore();
}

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
