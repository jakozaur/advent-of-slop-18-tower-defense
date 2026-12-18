import { INK, glow, px, type Ctx } from '../territory';
import type { Turret } from './types';

const SIG = '#5b8cff', DEEP = '#2f4fd6', PALE = '#d7e5ff', CORE = '#ffffff';
const DIM_HI = '#7286bd', DIM_MID = '#43579b', DIM_LO = '#2d3a6e';
const STONE_HI = '#a8a1d1', STONE_LT = '#7f78ad', STONE = '#5d5784', STONE_SH = '#413d63', STONE_DK = '#2c2947';
const COPPER_HI = '#e8a75c', COPPER = '#c97e3f', COPPER_DK = '#7c4520';
const MX = 0, MY = -14;
const stage = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));

/** One elliptical accelerator loop, 1px INK rim, lit from the upper left, with a spark travelling it. */
function loopRing(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, hi: string, mid: string, lo: string, wave: number): void {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.55 || d > 1.08) continue;
      let color = dy < -0.28 ? hi : dy > 0.38 ? lo : mid;
      if (d > 0.96 || d < 0.65) color = INK;
      if (wave >= 0) {
        const phase = (Math.atan2(dy * ry, dx * rx) / (Math.PI * 2) + 1) % 1;
        if ((phase - wave + 1) % 1 < 0.09) color = CORE;
      }
      px(ctx, x, y, 1, 1, color);
    }
  }
}

const turret: Turret = {
  name: 'Mercy Klystrons',
  origin: 'Twin SLAC klystron pylons in Menlo Park loop royal fire at prey already weakened.',
  muzzle: [MX, MY],
  draw(ctx, s) {
    const tier = Math.max(2, Math.min(6, s.tier)), side = s.side, b = stage(s.build, 0, 1), lit = s.active;
    const ph = s.time * 1.6 + (side > 0 ? 1.4 : 0);
    const bob = lit && Math.sin(ph) > 0.55 ? -1 : lit && Math.sin(ph) < -0.55 ? 1 : 0;
    const sway = Math.round(Math.sin(s.time * 2.1 + (side > 0 ? 2.1 : 0.4)));
    const pulse = Math.sin(s.time * 2.8 + (side > 0 ? 1 : 0)) > 0;
    const plinthP = stage(b, 0, 0.22), shaftP = stage(b, 0.12, 0.5), headP = stage(b, 0.38, 0.62);
    const ringP = stage(b, 0.5, 0.85), ornP = stage(b, 0.72, 1);
    const hi = lit ? PALE : DIM_HI, mid = lit ? SIG : DIM_MID, lo = lit ? DEEP : DIM_LO;
    const coreCol = lit ? (pulse ? CORE : SIG) : DIM_MID;
    // Foundation plinth, widening as it is laid. A stub slab is there at build 0.
    const plinthHalf = tier <= 2 ? 6 : tier <= 4 ? 7 : 8;
    const pHalf = Math.max(4, Math.round(plinthHalf * (0.45 + 0.55 * plinthP)));
    px(ctx, -pHalf, 0, pHalf * 2 + 1, 1, STONE_LT); px(ctx, 0, 0, pHalf + 1, 1, STONE_SH);
    px(ctx, -pHalf + 1, 0, 3, 1, STONE_HI); px(ctx, -pHalf, 1, pHalf * 2 + 1, 1, STONE);
    px(ctx, 1, 1, pHalf, 1, STONE_SH); px(ctx, -pHalf, 0, 1, 3, INK);
    px(ctx, pHalf, 0, 1, 3, INK); px(ctx, -pHalf, 2, pHalf * 2 + 1, 1, INK);
    if (tier >= 5 && plinthP > 0.7) {
      px(ctx, -pHalf, -2, 2, 2, STONE_LT); px(ctx, pHalf - 1, -2, 2, 2, STONE_SH);
      px(ctx, -pHalf, -2, 1, 2, INK); px(ctx, pHalf, -2, 1, 2, INK);
      if (tier >= 6) {
        const flame = lit ? (Math.sin(s.time * 7 + side) > 0 ? CORE : PALE) : DIM_MID;
        px(ctx, -pHalf, -3, 2, 1, flame); px(ctx, pHalf - 1, -3, 2, 1, flame);
      }
    }
    // Stone shaft rising course by course from the plinth.
    const shaftHalf = tier <= 2 ? 4 : 5, visible = Math.round(shaftP * 9);
    for (let y = -visible; y <= -1; y++) {
      const hw = y < -6 ? shaftHalf - 1 : shaftHalf;
      px(ctx, -hw, y, hw, 1, STONE_LT); px(ctx, 0, y, hw, 1, STONE_SH);
      px(ctx, -hw, y, 1, 1, INK); px(ctx, hw - 1, y, 1, 1, INK);
      if ((y + 10) % 3 === 0) px(ctx, -hw + 1, y, hw - 2, 1, STONE_DK);
    }
    if (tier >= 3 && shaftP > 0.75) {
      if (side < 0) {
        px(ctx, -3, -7, 2, 4, INK); px(ctx, -2, -6, 1, 2, lit ? (pulse ? PALE : SIG) : DIM_MID);
      } else {
        for (let i = 0; i < 3; i++) px(ctx, i % 2 ? 1 : 0, -7 + i * 2, 3, 1, lit ? SIG : DIM_MID);
      }
    }
    // Copper klystron tube on the inner flank, growing down from the collar.
    if (tier >= 3 && headP > 0.2) {
      const tubeRows = Math.round(stage(headP, 0.15, 0.85) * 6), tx = side < 0 ? shaftHalf : -shaftHalf - 2;
      for (let i = 0; i < tubeRows; i++) {
        px(ctx, tx, -10 + i, 2, 1, i % 3 === 2 ? COPPER_DK : COPPER); px(ctx, tx, -10 + i, 1, 1, COPPER_HI);
      }
    }
    // Collar, shoulder blocks and the twin prongs that cradle the loop.
    if (headP > 0.45) {
      const off = headP > 0.85 ? 0 : 1, cHalf = tier <= 2 ? 5 : 6;
      px(ctx, -cHalf, -11 + off, cHalf * 2, 1, STONE_HI); px(ctx, -cHalf, -10 + off, cHalf, 1, STONE);
      px(ctx, 0, -10 + off, cHalf, 1, STONE_SH); px(ctx, -cHalf, -11 + off, 1, 2, INK); px(ctx, cHalf - 1, -11 + off, 1, 2, INK);
      if (tier >= 4 && headP > 0.7) {
        px(ctx, -cHalf - 1, -12 + off, 3, 2, STONE_LT); px(ctx, cHalf - 1, -12 + off, 3, 2, STONE_SH);
        px(ctx, -cHalf - 1, -12 + off, 1, 2, INK); px(ctx, cHalf + 1, -12 + off, 1, 2, INK);
      }
      const prongH = Math.round(stage(headP, 0.5, 1) * 4);
      for (let i = 0; i < prongH; i++) {
        const y = -12 - i + off;
        px(ctx, -5, y, 2, 1, STONE); px(ctx, 3, y, 2, 1, STONE_SH);
        px(ctx, -5, y, 1, 1, INK); px(ctx, 4, y, 1, 1, INK);
        px(ctx, -4, y, 1, 1, lit ? SIG : DIM_MID); px(ctx, 3, y, 1, 1, lit ? SIG : DIM_MID);
      }
    }
    // The loop rises out of the prongs and opens to full size as it forms.
    if (ringP > 0) {
      const rxBase = tier >= 6 ? 6 : tier <= 2 ? 4 : 5, ryBase = tier <= 2 ? 3 : 4;
      const rx = Math.max(2, Math.round(rxBase * (0.35 + 0.65 * ringP)));
      const ry = Math.max(2, Math.round(ryBase * (0.35 + 0.65 * ringP)));
      const cy = MY + bob + (s.fire > 0.5 ? 1 : 0) + Math.round((1 - ringP) * 3);
      loopRing(ctx, MX, cy, rx, ry, hi, mid, lo, lit && b >= 1 ? (s.time * 0.16) % 1 : -1);
      if (tier >= 4 && ringP > 0.8) {
        px(ctx, -rx - 1, cy, 1, 1, hi); px(ctx, rx + 1, cy, 1, 1, hi);
        px(ctx, MX, cy - ry - 1, 1, 1, hi); px(ctx, MX, cy + ry + 1, 1, 1, hi);
      }
      if (ringP > 0.55) {
        if (lit) glow(ctx, MX, cy, tier >= 6 ? 3 : 2, SIG, 0.4);
        px(ctx, -1, cy - 1, 3, 3, coreCol);
        if (tier >= 6) { px(ctx, -2, cy, 5, 1, lit ? PALE : DIM_MID); px(ctx, MX, cy - 2, 1, 5, lit ? PALE : DIM_MID); }
        px(ctx, MX, cy - 1, 1, 3, lit ? CORE : DIM_HI);
      }
      if (tier >= 5 && ringP > 0.85) {
        const n = tier >= 6 ? 4 : 3;
        for (let i = 0; i < n; i++) {
          const a = s.time * 0.85 + i * ((Math.PI * 2) / n) + (side > 0 ? 0.6 : 0);
          px(ctx, MX + Math.round(Math.cos(a) * (rx + 1)), cy + Math.round(Math.sin(a) * (ry + 1)), 1, 1, lit ? (i % 2 ? PALE : CORE) : DIM_HI);
        }
      }
    }
    // Partner ornaments on the outer flank: a swaying lantern left, a copper bell right.
    if (tier >= 4 && ornP > 0) {
      const drop = Math.round((1 - ornP) * 2);
      if (side < 0) {
        const lx = -8 + sway, ly = -9 + drop;
        px(ctx, -6 + sway, -11, 1, 2, INK); px(ctx, lx, ly, 3, 5, INK);
        px(ctx, lx + 1, ly + 1, 1, 3, lit ? (pulse ? PALE : SIG) : DIM_MID); px(ctx, lx + 1, ly + 1, 1, 1, lit ? CORE : DIM_HI);
        if (lit) glow(ctx, lx + 1, ly + 2, sway < 0 ? 1 : 2, SIG, 0.5);
      } else {
        const bx = 6 + sway, by = -10 + drop;
        px(ctx, bx, -11, 1, 2, INK); px(ctx, bx - 1, by, 3, 1, COPPER_HI);
        px(ctx, bx - 2, by + 1, 5, 2, COPPER); px(ctx, bx - 1, by + 1, 1, 2, COPPER_HI);
        px(ctx, bx - 2, by + 1, 1, 2, INK); px(ctx, bx + 2, by + 1, 1, 2, INK);
        px(ctx, bx - 2, by + 3, 5, 1, INK); px(ctx, bx, by + 4, 1, 1, lit ? PALE : DIM_HI);
      }
    }
    // Tier 5 crest: a crescent moon for the left partner, a four point spark for the right.
    if (tier >= 5 && ornP > 0.35) {
      const rise = Math.round((1 - ornP) * 2);
      if (side < 0) {
        px(ctx, -5, -19 + rise, 1, 1, hi); px(ctx, -6, -18 + rise, 1, 3, hi);
        px(ctx, -5, -18 + rise, 1, 1, mid); px(ctx, -5, -16 + rise, 1, 1, mid); px(ctx, -5, -15 + rise, 1, 1, hi);
      } else {
        const sy = -17 + rise;
        px(ctx, 6, sy - 2, 1, 5, hi); px(ctx, 4, sy, 5, 1, hi);
        px(ctx, 5, sy - 1, 1, 1, mid); px(ctx, 7, sy - 1, 1, 1, mid); px(ctx, 5, sy + 1, 1, 1, mid); px(ctx, 7, sy + 1, 1, 1, mid);
        px(ctx, 6, sy, 1, 1, lit ? CORE : DIM_HI);
      }
    }
    // Firing flash at the fixed muzzle, whatever the loop is doing.
    if (lit && s.fire > 0.05 && ringP > 0.55) {
      glow(ctx, MX, MY, Math.round(3 + s.fire * 3), SIG, 0.3 + s.fire * 0.6);
      px(ctx, MX - 1, MY - 1, 3, 3, s.fire > 0.4 ? PALE : SIG);
      px(ctx, MX - 2, MY, 5, 1, s.fire > 0.4 ? CORE : PALE); px(ctx, MX, MY - 2, 1, 5, s.fire > 0.4 ? CORE : PALE);
    }
  },
};

export default turret;
