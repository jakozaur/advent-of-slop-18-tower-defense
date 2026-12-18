// The territory contract. One module per model in src/territories/<name>.ts, each `export default` a Territory.
// The board (src/board.ts) owns the island, cliffs, water, road, bridges, enemies and nameplates.
// A territory owns its combat numbers, its biome palette and the pixel art standing on its island.
// Full instructions, scale and a worked example: TERRITORIES.md. Reference module: src/territories/fable.ts.

export type Effect = 'splash' | 'slow' | 'chain' | 'pierce' | 'execute' | 'burn' | 'pulse' | 'gust';

/** A plain 2D context on the 640 x 320 pixel buffer. 1 unit = 1 art pixel, shown as a block of 2 to 4 screen pixels. */
export type Ctx = CanvasRenderingContext2D;

/** Three tones of one material, in this order: shadow, base, highlight. Hex strings. */
export type Ramp = [shadow: string, base: string, highlight: string];

export interface Biome {
  /** Walkable top surface of the island: grass, snow, sand, ash... */
  ground: Ramp;
  /** Cliff walls around the island and the knoll under the tower. */
  cliff: Ramp;
  /** Sparse bright single pixels sprinkled on the ground: flowers, embers, frost glints. */
  speck: string;
}

export interface TowerState {
  /** Seconds since the board started. Drive idle animation from this. */
  time: number;
  /** Upgrade level 0..6 (default 2). 0 is dormant, 6 is blazing. Show it: more glow, banners, rings, lit windows. */
  compute: number;
  /** True while this territory is selected by the player. */
  selected: boolean;
  /** 1 at the instant this tower fires, falling linearly to 0 over 0.32 s. 0 while idle. Use for recoil and flash. */
  fire: number;
  /** Offset in art pixels from the tower anchor to its most recent target (0, 0 before the first shot). */
  aimX: number;
  aimY: number;
}

export interface SatelliteState {
  time: number;
  /** Which satellite this is, 0..5. Satellite n exists while compute > n. */
  index: number;
  /** Stable 0..1 random number for this satellite. */
  seed: number;
  /** Same meaning as TowerState.fire, for shots leaving this satellite. */
  fire: number;
  selected: boolean;
}

export interface PropState {
  time: number;
  /** 0 = tall landmark (tree, spire, pylon), 1 = medium (bush, boulder), 2 = small ground detail (tuft, pebble). */
  size: 0 | 1 | 2;
  /** Stable 0..1 random number for this prop. Use it to pick a variant, a tint or an animation phase. */
  seed: number;
}

export interface ShotState {
  /** Muzzle and target in buffer pixels (not translated). */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Seconds since the shot was fired, 0..0.32. */
  age: number;
  /** age / 0.32, so 0 at launch and 1 at impact. */
  t: number;
  time: number;
}

export interface Territory {
  /** Model name. The board prints it on the nameplate. */
  name: string;
  /** Bright signature hex colour: nameplate dot, selection ring, default shots. */
  color: string;
  /** Short evocative name of the attack. */
  ability: string;
  /** One plain sentence on how it fights. */
  description: string;
  /** Damage per shot before compute. damage / interval should be 10. */
  damage: number;
  /** Seconds between shots. */
  interval: number;
  effect: Effect;

  biome: Biome;
  /** Origin = centre of the tower footprint on top of its knoll. Stay inside x -18..18, y -52..6. */
  drawTower(ctx: Ctx, s: TowerState): void;
  /** Origin = centre of the satellite footprint on the ground. Stay inside x -7..7, y -16..3. */
  drawSatellite(ctx: Ctx, s: SatelliteState): void;
  /** Scenery scattered over the island by the board. Origin = where it touches the ground. Sizes: see PropState. */
  drawProp(ctx: Ctx, s: PropState): void;
  /** Optional bespoke projectile. Without it the board draws a default for `effect` in `color`. */
  drawShot?(ctx: Ctx, s: ShotState): void;
}

// ---------------------------------------------------------------------------------------------------------------
// Pixel helpers. Optional, but they keep the whole map in one hand.

/** The shared outline colour. Outline every sprite with it instead of pure black. */
export const INK = '#17141f';

/** One crisp rectangle on whole pixels. */
export function px(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Stamp hand-pixelled art. Each string is a row, each character a pixel looked up in `palette`.
 * Space and '.' are transparent, as is any character missing from the palette.
 * (x, y) is the top-left corner; pass `flip` to mirror horizontally.
 */
export function sprite(
  ctx: Ctx,
  art: readonly string[],
  palette: Readonly<Record<string, string>>,
  x: number,
  y: number,
  flip = false,
): void {
  const ox = Math.round(x);
  const oy = Math.round(y);
  for (let r = 0; r < art.length; r++) {
    const row = art[r]!;
    const n = row.length;
    let c = 0;
    while (c < n) {
      const ch = row[flip ? n - 1 - c : c]!;
      const color = palette[ch];
      let run = 1;
      while (c + run < n && row[flip ? n - 1 - c - run : c + run] === ch) run++;
      if (color !== undefined) {
        ctx.fillStyle = color;
        ctx.fillRect(ox + c, oy + r, run, 1);
      }
      c += run;
    }
  }
}

/** Stable pseudo-random 0..1 from a seed and an optional channel, for variation without Math.random. */
export function rnd(seed: number, channel = 0): number {
  const v = Math.sin(seed * 127.1 + channel * 311.7 + 0.137) * 43758.5453;
  return v - Math.floor(v);
}

/** Blend two #rrggbb colours, t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k);
  const g = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k);
  const bl = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

/**
 * Chunky additive light: concentric pixel diamonds fading outwards. Use for orbs, flames, muzzle flashes.
 * `strength` 0..1 scales the brightness.
 */
export function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, strength = 1): void {
  const cx = Math.round(x);
  const cy = Math.round(y);
  const r = Math.max(1, Math.round(radius));
  const before = ctx.globalCompositeOperation;
  const alpha = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = color;
  for (let ring = r; ring >= 1; ring -= Math.max(1, Math.floor(r / 4))) {
    ctx.globalAlpha = alpha * Math.max(0, Math.min(1, strength)) * 0.16;
    for (let dy = -ring; dy <= ring; dy++) {
      const half = ring - Math.abs(dy);
      ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
    }
  }
  ctx.globalCompositeOperation = before;
  ctx.globalAlpha = alpha;
}
