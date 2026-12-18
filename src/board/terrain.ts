// Bakes the static part of the diorama once: sea, eight islands with cliffs, the road, bridges and tower knolls.
// Everything is computed per pixel on the 640 x 320 buffer with ordered dithering, then never touched again.

import { INK, mix, sprite, type Ramp, type Territory } from '../territory';
import {
  CHANNEL_X, CHANNEL_Y, GH, H, ISLES, KNOLL, KNOLL_RX, KNOLL_RY, LAND, ROAD_R, ROAD_SQ, W,
  fbm, hash2, isleRough, isleSdf, vnoise, type Road,
} from './world';

export interface Terrain {
  canvas: HTMLCanvasElement;
  /** Screen space: island index under each pixel (tops and cliffs), -1 for sea and bridges. */
  owner: Int8Array;
  /** Screen-space outline of each island as x, y pairs. */
  rims: Int16Array[];
  /** Shoreline pixels as x, y, ring triples. Ring 0 breaks on a cliff foot, 2 laps the far shores, 1 is the swell. */
  foam: Int16Array;
  /** Open-water pixels as x, y pairs, for glints. */
  glints: Int16Array;
  /** Elevation of the ground at a ground coordinate. */
  elev(x: number, y: number): number;
  /** True when a ground point is plain island ground with `margin` pixels to spare: no road, knoll, coast. */
  free(x: number, y: number, margin: number): boolean;
  /** Normalised distance to the road centre line: below 1 is road. */
  roadAt(x: number, y: number): number;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function pack(hex: string): number {
  const v = parseInt(hex.slice(1), 16);
  return (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255)) >>> 0;
}

function ramp5(r: Ramp): number[] {
  return [r[0], mix(r[0], r[1], 0.5), r[1], mix(r[1], r[2], 0.5), r[2]].map(pack);
}

const SEA = ['#050a1a', '#071228', '#091b36', '#0b2744', '#0e3854', '#135066', '#1c6e79', '#2f9790'].map(pack);
const SEA_SHADE = pack('#040816');
const ROADC = ['#a48f6a', '#c3b088', '#dccda6', '#ece2c2', '#f8f1da'].map(pack);
const STONE = ['#3f3b4e', '#655f70', '#928a95', '#bdb5b0', '#e2dbcc'].map(pack);
const ARCH_DARK = pack('#050b19');
const ARCH_WET = pack('#0b2a40');

const STACKS: { x: number; y: number; big: boolean }[] = [
  { x: CHANNEL_X[0]!, y: CHANNEL_Y + 5, big: true },
  { x: CHANNEL_X[1]!, y: CHANNEL_Y + 3, big: true },
  { x: CHANNEL_X[2]!, y: CHANNEL_Y + 5, big: true },
  { x: CHANNEL_X[0]! - 1, y: 31, big: false },
  { x: CHANNEL_X[1]! + 1, y: 28, big: false },
  { x: CHANNEL_X[2]! + 1, y: 31, big: false },
  { x: 3, y: CHANNEL_Y + 4, big: true },
  { x: W - 4, y: CHANNEL_Y, big: false },
  { x: CHANNEL_X[0]! + 1, y: 304, big: false },
  { x: CHANNEL_X[1]! - 1, y: 306, big: false },
  { x: CHANNEL_X[2]! - 1, y: 304, big: false },
];

/** Where the open-sea rocks stand, so the board can crown the big ones with crystals. */
export const SEA_STACKS = STACKS;

const STACK_BIG = [
  '....oo.....',
  '...oLLo....',
  '..oLLldo...',
  '..oLlldo.o.',
  '.oLLlddooLo',
  '.oLlldddLdo',
  'oLLllddDldo',
  'oLlllddDDdo',
  'olllddDDDDo',
  'wolddDDDDow',
  '.wwoooooww.',
  '..w.www.w..',
];

const STACK_SMALL = [
  '...oo..',
  '..oLlo.',
  '.oLldo.',
  '.oLlddo',
  'oLlldDo',
  'ollddDo',
  'woodDow',
  '.wwoow.',
];

const STACK_PAL = { o: INK, L: '#b4bccb', l: '#7f89a0', d: '#535c78', D: '#343a56', w: '#bff3ee' };

export function bakeTerrain(territories: Territory[], road: Road): Terrain {
  const N = W * GH;

  // --- Road distance in ground space ---------------------------------------------------------------------------
  const roadD = new Float32Array(N).fill(9);
  const reach = Math.ceil(ROAD_R * 1.9);
  for (const s of road.samples) {
    const x0 = Math.max(0, Math.floor(s.x - reach));
    const x1 = Math.min(W - 1, Math.ceil(s.x + reach));
    const y0 = Math.max(0, Math.floor(s.y - reach));
    const y1 = Math.min(GH - 1, Math.ceil(s.y + reach));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x - s.x, (y - s.y) / ROAD_SQ) / ROAD_R;
        const i = y * W + x;
        if (d < roadD[i]!) roadD[i] = d;
      }
    }
  }

  // --- Islands, bridges, knolls -----------------------------------------------------------------------------------
  const isle = new Int8Array(N).fill(-1);
  const bridge = new Uint8Array(N); // 1 = runs east-west, 2 = runs north-south
  const knoll = new Uint8Array(N);
  const elev = new Uint8Array(N);
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      for (let k = 0; k < ISLES.length; k++) {
        const c = ISLES[k]!;
        if (Math.abs(x - c.cx) > 78 || Math.abs(y - c.cy) > 63) continue;
        if (isleRough(k, x, y) < 0 || (roadD[i]! < 1.8 && isleSdf(k, x, y) < 1.5)) isle[i] = k;
      }
      const k = isle[i]!;
      if (k >= 0) {
        elev[i] = LAND;
        const t = ISLES[k]!.tower;
        const wob = 1 + 0.14 * (vnoise(x * 0.3, y * 0.4, 600 + k) - 0.5);
        const rr = Math.hypot((x - t.x) / (KNOLL_RX * wob), (y - t.y) / (KNOLL_RY * wob));
        if (rr < 1) {
          knoll[i] = 1 + Math.min(200, Math.floor(rr * 200));
          elev[i] = LAND + KNOLL;
        }
      } else if (roadD[i]! < 1.3) {
        bridge[i] = y > 148 && y < 184 ? 2 : 1;
        elev[i] = LAND;
      }
    }
  }

  // Span of each east-west bridge, for its arch.
  const spans = new Map<number, { lo: number; hi: number }>();
  const spanKey = (x: number, y: number): number =>
    (x < CHANNEL_X[1]! - 79 ? 0 : x < CHANNEL_X[2]! - 79 ? 1 : 2) + (y < CHANNEL_Y ? 0 : 4);
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < W; x++) {
      if (bridge[y * W + x] !== 1) continue;
      const key = spanKey(x, y);
      const s = spans.get(key);
      if (s === undefined) spans.set(key, { lo: x, hi: x });
      else { s.lo = Math.min(s.lo, x); s.hi = Math.max(s.hi, x); }
    }
  }

  const land = (x: number, y: number): boolean => x >= 0 && x < W && y >= 0 && y < GH && isle[y * W + x]! >= 0;
  const solid = (x: number, y: number): boolean => x >= 0 && x < W && y >= 0 && y < GH && elev[y * W + x]! > 0;

  // --- Palettes -------------------------------------------------------------------------------------------------
  const ground = territories.map((t) => ramp5(t.biome.ground));
  const cliff = territories.map((t) => ramp5(t.biome.cliff));
  const speck = territories.map((t) => pack(t.biome.speck));
  const edge = territories.map((t) => pack(mix(t.biome.ground[0], INK, 0.5)));
  const pick = (ramp: number[], t: number, x: number, y: number): number => {
    const b = BAYER[(y & 3) * 4 + (x & 3)]! / 16;
    return ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(t + b)))]!;
  };
  /** Like pick, but with a narrow dither band: flat fields of colour with a short stippled seam between them. */
  const calm = (ramp: number[], t: number, x: number, y: number): number => {
    const b = (BAYER[(y & 3) * 4 + (x & 3)]! / 16 - 0.5) * 0.5 + 0.5;
    return ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(t + b)))]!;
  };

  /** Lowest land row of column x near row y: where the south cliff starts. */
  const coastY = (x: number, y: number): number => {
    for (let yy = y + 7; yy >= y - 9; yy--) if (solid(x, yy) && !solid(x, yy + 1)) return yy;
    return NaN;
  };

  function topColor(x: number, y: number): number {
    const i = y * W + x;
    const k = isle[i]!;
    const nd = roadD[i]!;
    const br = bridge[i]!;
    if (br !== 0) {
      if (nd < 0.8) {
        const joint = br === 1 ? x % 4 === 0 : y % 4 === 0;
        return pick(ROADC, 2.5 + fbm(x * 0.11, y * 0.16, 77) * 1.4 - (joint ? 1.2 : 0), x, y);
      }
      if (br === 1) return STONE[roadD[i + W]! < nd ? 2 : 4]!;
      return STONE[roadD[i + 1]! < nd ? 4 : 1]!;
    }
    if (nd < 1) {
      const v = fbm(x * 0.11, y * 0.16, 77);
      if (nd >= 0.76) return pick(ROADC, 0.4 + v * 1.5, x, y);
      const h = hash2(x, y, 31);
      return pick(ROADC, 2.5 + v * 1.7 - (h < 0.035 ? 1.4 : 0), x, y);
    }
    const kn = knoll[i]!;
    if (kn !== 0) {
      const rr = (kn - 1) / 200;
      const c = ISLES[k]!.tower;
      if (rr > 0.72) {
        const lit = (c.x - x) / KNOLL_RX + (c.y - y) / KNOLL_RY;
        return pick(cliff[k]!, 2.6 + lit * 1.1 + (hash2(x >> 1, y, 71) - 0.5) * 1.6, x, y);
      }
      return pick(ground[k]!, 2.6 + fbm(x * 0.09, y * 0.14, 300 + k) * 1.4, x, y);
    }
    const g = ground[k]!;
    if (!solid(x, y - 1) || !solid(x - 1, y)) return edge[k]!;
    if (nd < 1.24 && hash2(x, y, 44) < 0.82) return g[0]!;
    let t = 1.0 + fbm(x * 0.05, y * 0.085, 300 + k * 13) * 2.5;
    if (!solid(x, y + 1)) t = 4;
    else if (!solid(x, y - 2) || !solid(x - 2, y) || !solid(x - 1, y - 1)) t += 1.1;
    else if (!solid(x, y + 2)) t += 0.7;
    if (!solid(x + 1, y)) t -= 1.2;
    const h = hash2(x, y, 500 + k);
    if (h > 0.9945) return speck[k]!;
    // Tufts: a dark blade with a lit tip up and to the right.
    if (h < 0.03) t -= 1.2;
    else if (hash2(x - 1, y + 1, 500 + k) < 0.03) t += 1.2;
    return calm(g, t, x, y);
  }

  function faceColor(x: number, yTop: number, r: number, drop: number): number {
    const i = yTop * W + x;
    const sy = yTop + r;
    if (bridge[i] === 1) {
      const span = spans.get(spanKey(x, yTop))!;
      const mid = (span.lo + span.hi) / 2;
      const half = (span.hi - span.lo) / 2 - 2.5;
      const u = (x - mid) / half;
      const open = Math.abs(u) < 1 ? 7.4 * Math.sqrt(1 - u * u) : -1;
      const fromSea = drop - 1 - r;
      if (fromSea < open - 0.7) return fromSea < 2 ? ARCH_WET : ARCH_DARK;
      if (fromSea < open + 0.8) return STONE[4]!;
      if (r === 0) return STONE[4]!;
      const joint = r % 3 === 0 || (x + (r > 3 ? 2 : 0)) % 4 === 0;
      return STONE[joint ? 1 : r > 6 ? 2 : 3]!;
    }
    if (bridge[i] === 2) return STONE[r < 2 ? 3 : 1]!;
    const k = isle[i]!;
    const c = cliff[k]!;
    const yl = coastY(x - 2, yTop);
    const yr = coastY(x + 2, yTop);
    const slope = (Number.isNaN(yr) ? yTop - 6 : yr) - (Number.isNaN(yl) ? yTop - 6 : yl);
    const light = Math.max(-1, Math.min(1, slope / 3));
    if (drop <= KNOLL) {
      if (r === 0) return pick(c, 3.4 + light, x, sy);
      return pick(c, 2.1 + light * 1.2 - r * 0.45 + (hash2(x, 3, 80 + k) < 0.2 ? -1 : 0), x, sy);
    }
    const fringe = 1 + Math.floor(hash2(x, 0, 900 + k) * 2.5);
    if (r < fringe) return ground[k]![r === 0 ? 1 : 0]!;
    if (r === drop - 1) return c[0]!;
    let t = 2.3 + light * 1.25 - (r / drop) * 1.5 + (vnoise(x * 0.33, sy * 0.8, 140 + k) - 0.5) * 1.5;
    if (hash2(x, 7, 60 + k) < 0.15) t -= 1.3;
    if (r === 5 + (hash2(x >> 2, 3, 50 + k) < 0.5 ? 1 : 0)) t += 1.2;
    if (r === fringe) t -= 1;
    return pick(c, t, x, sy);
  }

  // --- Column painter: back to front, each column on its own ------------------------------------------------------
  const pix = new Uint32Array(W * H);
  const kind = new Uint8Array(W * H); // 0 sea, 1 top, 2 cliff face
  const owner = new Int8Array(W * H).fill(-1);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < GH - 1; y++) {
      const i = y * W + x;
      const e = elev[i]!;
      if (e === 0) continue;
      const sy = y - e;
      if (sy >= 0 && sy < H) {
        pix[sy * W + x] = topColor(x, y);
        kind[sy * W + x] = 1;
        owner[sy * W + x] = isle[i]!;
      }
      const drop = e - elev[i + W]!;
      for (let r = 0; r < drop; r++) {
        const fy = sy + 1 + r;
        if (fy < 0 || fy >= H) continue;
        pix[fy * W + x] = faceColor(x, y, r, drop);
        kind[fy * W + x] = 2;
        owner[fy * W + x] = isle[i]!;
      }
    }
  }

  // --- Sea -------------------------------------------------------------------------------------------------------
  const dist = new Float32Array(W * H).fill(999);
  for (let i = 0; i < W * H; i++) if (kind[i] !== 0) dist[i] = 0;
  const relax = (i: number, j: number, cost: number): void => {
    if (dist[j]! + cost < dist[i]!) dist[i] = dist[j]! + cost;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x > 0) relax(i, i - 1, 1);
      if (y > 0) relax(i, i - W, 1);
      if (x > 0 && y > 0) relax(i, i - W - 1, 1.41);
      if (x < W - 1 && y > 0) relax(i, i - W + 1, 1.41);
    }
  }
  for (let y = H - 1; y >= 0; y--) {
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (x < W - 1) relax(i, i + 1, 1);
      if (y < H - 1) relax(i, i + W, 1);
      if (x < W - 1 && y < H - 1) relax(i, i + W + 1, 1.41);
      if (x > 0 && y < H - 1) relax(i, i + W - 1, 1.41);
    }
  }
  const foam: number[] = [];
  const glints: number[] = [];
  const skerries: number[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (kind[i] !== 0) continue;
      const d = dist[i]!;
      let under = 0;
      for (let u = 1; u <= 7 && y - u >= 0; u++) {
        if (kind[(y - u) * W + x] === 2) { under = u; break; }
      }
      const wob = d + (vnoise(x * 0.07, y * 0.11, 5) - 0.5) * 6;
      let t = 1.7 + 4.9 * Math.exp(-Math.max(0, wob) / 6.5) + (fbm(x * 0.018, y * 0.03, 9) - 0.5) * 1.5;
      const rim = Math.min(x, W - 1 - x, y * 1.3, (H - 1 - y) * 1.3);
      if (rim < 34) t -= ((34 - rim) / 34) * 1.3;
      if (hash2((x + (y & 1) * 2) >> 2, y, 11) < 0.06) t += 0.9;
      if (under > 0) t = Math.min(t, 1.2 + under * 0.42);
      const b = BAYER[(y & 3) * 4 + (x & 3)]! / 16;
      pix[i] = under === 1 ? SEA_SHADE : SEA[Math.max(0, Math.min(7, Math.floor(t + b)))]!;
      if (under === 1) foam.push(x, y, 0);
      else if (under === 2 || (d <= 1.01 && under === 0)) foam.push(x, y, 2);
      else if (d > 2.9 && d <= 4.05 && under === 0) foam.push(x, y, 1);
      else if (d > 7 && hash2(x, y, 23) < 0.0105) glints.push(x, y);
      if (d > 3.5 && d < 10 && under === 0 && x > 2 && x < W - 3 && y < H - 2 && hash2(x, y, 77) < 0.0028) skerries.push(x, y);
    }
  }

  // Skerries: pebbles of rock awash in the shallows.
  const ROCK = ['#b4bccb', '#7f89a0', '#3f4763', '#8fd6d2'].map(pack);
  for (let i = 0; i < skerries.length; i += 2) {
    const j = skerries[i + 1]! * W + skerries[i]!;
    if (kind[j] !== 0 || kind[j + 1] !== 0 || kind[j + W - 1] !== 0 || kind[j + W + 2] !== 0) continue;
    pix[j] = ROCK[0]!;
    pix[j + 1] = ROCK[1]!;
    pix[j + W - 1] = ROCK[1]!;
    pix[j + W] = ROCK[2]!;
    pix[j + W + 1] = ROCK[2]!;
    pix[j + W + 2] = ROCK[3]!;
  }

  // --- Island outlines for the selection glow ---------------------------------------------------------------------
  const rimLists: number[][] = ISLES.map(() => []);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = owner[y * W + x]!;
      if (k < 0) continue;
      const out = (xx: number, yy: number): boolean => xx < 0 || xx >= W || yy < 0 || yy >= H || kind[yy * W + xx] === 0;
      if (out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1)) rimLists[k]!.push(x, y);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  new Uint32Array(img.data.buffer).set(pix);
  ctx.putImageData(img, 0, 0);
  for (const s of STACKS) {
    const art = s.big ? STACK_BIG : STACK_SMALL;
    sprite(ctx, art, STACK_PAL, s.x - Math.floor(art[0]!.length / 2), s.y - art.length + 2);
  }

  const elevAt = (x: number, y: number): number => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || xi >= W || yi < 0 || yi >= GH) return 0;
    return elev[yi * W + xi]!;
  };
  const roadAt = (x: number, y: number): number => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || xi >= W || yi < 0 || yi >= GH) return 9;
    return roadD[yi * W + xi]!;
  };
  const free = (x: number, y: number, margin: number): boolean => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    for (const [dx, dy] of [[0, 0], [-margin, 0], [margin, 0], [0, -margin * 0.6], [0, margin * 0.6]] as const) {
      const px = Math.round(xi + dx);
      const py = Math.round(yi + dy);
      if (!land(px, py)) return false;
      const i = py * W + px;
      if (knoll[i] !== 0 || roadD[i]! < 1.3) return false;
    }
    return true;
  };

  return {
    canvas,
    owner,
    rims: rimLists.map((l) => Int16Array.from(l)),
    foam: Int16Array.from(foam),
    glints: Int16Array.from(glints),
    elev: elevAt,
    free,
    roadAt,
  };
}
