// Fable: the Fog Lantern. A Fresnel lamp room on a riveted portal pylon painted international orange, the colour
// of the Golden Gate. It keeps the Lantern Keep's attack: the lens lobs its light in a high arc.
// Partners differ by fog signal: the left one carries a brass horn, the right one a bell. Pennants fly outward.

import { INK, glow, mix, px, type Ctx } from '../territory';
import type { Turret } from './types';

const AMBER = '#ffa033';
const GOLD = '#ffd36b';
const CORE = '#fff8e0';
const O_HI = '#ff9a5c';
const O_MID = '#f0562a';
const O_LOW = '#a8301f';
const STONE_HI = '#f3ead8';
const STONE_MID = '#aea39d';
const STONE_LOW = '#62596f';
const GLASS = '#2b2234';
const DIM = '#5b4c52';
const LENS_Y = -13;

const cl = (v: number): number => Math.max(0, Math.min(1, v));

/** Tier 6 embers circling the lamp room. `front` picks the half of the orbit nearer the viewer. */
function embers(ctx: Ctx, time: number, side: number, front: boolean): void {
  for (let j = 0; j < 3; j++) {
    const a = time * 1.9 * side + (j / 3) * Math.PI * 2;
    if (Math.sin(a) > 0 !== front) continue;
    px(ctx, Math.cos(a) * 8, LENS_Y + Math.sin(a) * 2, 1, 1, j === 0 ? CORE : GOLD);
  }
}

const turret: Turret = {
  name: 'Fog Lantern',
  origin: "Point Bonita's Fresnel lamp on Golden Gate orange ironwork, lobbing light through fog.",
  muzzle: [0, LENS_Y],

  draw(ctx, s) {
    const { tier, side, time, fire } = s;
    // Construction stages: plinth spreads, pylon rises, gallery unfolds, lamp room lifts its cap, lens lights.
    const base = cl(s.build / 0.15);
    const rise = cl((s.build - 0.15) / 0.3);
    const deck = cl((s.build - 0.45) / 0.15);
    const room = cl((s.build - 0.6) / 0.22);
    const lit = cl((s.build - 0.82) / 0.18) * (s.active ? 1 : 0.22);
    const ph = Math.round(rise * 6);
    const rh = Math.round(room * 6);
    const done = s.build >= 1;
    const live = done && s.active;

    if (live && tier >= 6) embers(ctx, time, side, false);

    // Plinth.
    const bh = Math.round(base * 7);
    px(ctx, -bh, -1, bh * 2 + 1, 4, INK);
    if (bh > 1) {
      px(ctx, -bh + 1, 0, bh * 2 - 1, 1, STONE_HI);
      px(ctx, -bh + 1, 1, bh * 2 - 1, 1, STONE_MID);
      px(ctx, Math.max(0, bh - 4), 0, Math.min(3, bh - 1), 2, STONE_LOW);
      if (tier >= 6 && done) px(ctx, -1, 1, 3, 1, s.active ? GOLD : DIM);
    }

    // Portal pylon: two orange legs, a strut, and from tier 4 a cross-brace in the opening.
    if (ph > 0) {
      const top = -1 - ph;
      px(ctx, -5, top - 1, 4, ph + 1, INK);
      px(ctx, 2, top - 1, 4, ph + 1, INK);
      px(ctx, -4, top, 1, ph, O_HI);
      px(ctx, -3, top, 1, ph, O_MID);
      px(ctx, 3, top, 1, ph, O_MID);
      px(ctx, 4, top, 1, ph, O_LOW);
      if (ph >= 2) {
        px(ctx, -1, -3, 3, 1, INK);
        px(ctx, -1, -2, 3, 1, O_MID);
      }
      if (ph === 6 && tier >= 4) {
        px(ctx, -1, -6, 1, 1, O_HI);
        px(ctx, 1, -6, 1, 1, O_MID);
        px(ctx, 0, -5, 1, 1, O_MID);
        px(ctx, -1, -4, 1, 1, O_MID);
        px(ctx, 1, -4, 1, 1, O_LOW);
      }
    }

    // Gallery deck unfolds outward from the pylon head, then the rail posts stand up.
    if (deck > 0) {
      const gh = Math.round(1 + deck * 7);
      px(ctx, -gh, -9, gh * 2 + 1, 2, INK);
      px(ctx, -gh + 1, -9, gh * 2 - 1, 1, STONE_MID);
      px(ctx, -gh + 1, -9, gh, 1, STONE_HI);
    }
    if (deck >= 1) {
      px(ctx, -8, -11, 1, 2, INK);
      px(ctx, 8, -11, 1, 2, INK);
      // Fog signal on the outer tip, tier 3 up: brass horn on the left partner, swinging bell on the right.
      if (tier >= 3) {
        px(ctx, side * 8, -7, 1, 1, INK);
        if (side < 0) {
          px(ctx, -7, -6, 1, 1, GOLD);
          px(ctx, -8, -6, 1, 2, AMBER);
          px(ctx, -9, -7, 1, 4, fire > 0.3 ? CORE : GOLD);
        } else {
          const swing = live ? Math.round(Math.sin(time * 3) * 0.7) : 0;
          px(ctx, 8, -6, 1, 1, GOLD);
          px(ctx, 7, -5, 3, 1, AMBER);
          px(ctx, 7, -5, 1, 1, GOLD);
          px(ctx, 8 + swing, -4, 1, 1, INK);
        }
      }
    }

    // Lamp room rises pane by pane, carrying the cap on top. The cap hops on firing, like the keep's roof.
    if (deck >= 1) {
      const capY = -10 - rh;
      const hop = fire > 0.55 ? -1 : 0;
      if (rh > 0) {
        px(ctx, -4, capY + 1, 9, rh, INK);
        px(ctx, -3, capY + 1, 7, rh, GLASS);
        px(ctx, -3, capY + 1, 1, rh, mix(GLASS, CORE, 0.25 + lit * 0.2));
      }
      if (rh >= 5) {
        const hot = fire > 0.3;
        const wide = tier >= 5 ? 1 : 0;
        const body = hot ? GOLD : mix(DIM, AMBER, lit);
        px(ctx, -1 - wide, -14, 3 + wide * 2, 4, body);
        px(ctx, -2 - wide, -13, 5 + wide * 2, 2, body);
        px(ctx, -1, -13, 2, 2, hot || (tier >= 6 && live) ? CORE : mix(DIM, GOLD, lit));
        if (live) px(ctx, Math.round(Math.sin(time * 2 * side) * (2 + wide)), -13, 1, 2, CORE);
        if (lit > 0) glow(ctx, 0, LENS_Y, 3 + tier * 0.5, AMBER, lit * (0.35 + tier * 0.06 + 0.08 * Math.sin(time * 2.6)));
      }
      if (hop < 0) px(ctx, -3, capY, 7, 1, CORE);
      px(ctx, -6, capY + hop, 13, 1, INK);
      px(ctx, -5, capY + hop, 10, 1, O_MID);
      px(ctx, -5, capY + hop, 4, 1, O_HI);
      px(ctx, 3, capY + hop, 2, 1, O_LOW);
      px(ctx, -4, capY - 1 + hop, 9, 1, INK);
      px(ctx, -3, capY - 1 + hop, 7, 1, O_MID);
      px(ctx, -3, capY - 1 + hop, 3, 1, O_HI);
      if (tier >= 6 && rh === 6) px(ctx, -1, capY + hop, 3, 1, s.active ? GOLD : DIM);
      px(ctx, 0, capY - 2 + hop, 1, 1, tier >= 5 && live ? GOLD : INK);
      // Pennant flies outward: amber on the left partner, cream on the right.
      if (rh === 6) {
        const flag = side < 0 ? AMBER : CORE;
        px(ctx, side, capY - 2 + hop, 1, 1, flag);
        px(ctx, side * 2, capY - 2 + hop, 1, 1, flag);
        if (Math.floor(time * 5 + side) % 2 === 0) px(ctx, side * 3, capY - 2 + hop, 1, 1, side < 0 ? GOLD : AMBER);
      }
      // Suspension cables from the eave to the rail posts, tier 4 up.
      if (tier >= 4 && rh === 6) {
        for (const d of [-1, 1]) {
          px(ctx, d * 7, -15, 1, 2, d < 0 ? O_HI : O_LOW);
          px(ctx, d * 8, -13, 1, 2, d < 0 ? O_MID : O_LOW);
        }
      }
    }

    // Tier 5 up: the lens turns, sweeping a beam out one side and a shorter one out the other.
    if (live && tier >= 5) {
      const c = Math.cos(time * 1.6 * side);
      const len = Math.round(Math.abs(c) * 4);
      const alpha = ctx.globalAlpha;
      ctx.globalAlpha = alpha * 0.6;
      px(ctx, c > 0 ? 5 : -4 - len, LENS_Y, len, 1, GOLD);
      ctx.globalAlpha = alpha * 0.3;
      px(ctx, c > 0 ? -4 - (len >> 1) : 5, LENS_Y, len >> 1, 1, GOLD);
      ctx.globalAlpha = alpha;
    }
    if (live && tier >= 6) embers(ctx, time, side, true);

    // Welding sparks at the working edge while under construction.
    if (s.build > 0 && !done) {
      const y = rise < 1 ? -2 - ph : deck < 1 ? -9 : room < 1 ? -10 - rh : LENS_Y;
      const f = Math.floor(time * 14) % 3;
      px(ctx, f === 0 ? side * 3 : f === 1 ? -side * 2 : side, y - (f === 2 ? 1 : 0), 1, 1, f === 1 ? GOLD : CORE);
      glow(ctx, side * 2, y, 2, AMBER, 0.6);
    }

    // Firing flash at the lens.
    if (fire > 0 && done) {
      glow(ctx, 0, LENS_Y, 4 + fire * 4, GOLD, fire);
      if (fire > 0.6) px(ctx, -1, LENS_Y, 2, 2, CORE);
    }
  },
};

export default turret;
