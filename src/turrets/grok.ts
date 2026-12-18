// Arrester Fork: Memphis busbars over Colossus, rebuilt in the storm highland's basalt and copper.
// Storm Fork leaves the rod tip. Left partner keeps heather; the right flies a storm pennant.

import { INK, glow, mix, px, type Ctx } from '../territory';
import type { Turret } from './types';

const YELLOW = '#ffe94a', HOT = '#fff6b8', WHITE = '#fffef6', AMBER = '#c48a18', DEAD = '#3a4558';
const SH = '#d4cce4', SL = '#8c84a4', SB = '#564e68', SD = '#3a3448', SK = '#1c1828';
const MQ = '#e8f0f6', MN = '#8ea2b6', CT = '#f6c888', CS = '#d0843c', CR = '#6e3c18';
const HH = '#e8c8ff', HV = '#7a52a8', TIP = -18;
const cl = (v: number) => Math.max(0, Math.min(1, v));

function shaft(ctx: Ctx, y: number, h: number, half: number, hi: string, mid: string, lo: string): void {
  if (h <= 0) return;
  px(ctx, -half, y, 1, h, INK);
  px(ctx, half, y, 1, h, INK);
  if (half === 1) return px(ctx, 0, y, 1, h, mid);
  px(ctx, 1 - half, y, half * 2 - 1, h, mid);
  px(ctx, 1 - half, y, half - 1, h, hi);
  px(ctx, 1, y, half - 1, h, lo);
}

const turret: Turret = {
  name: 'Arrester Fork',
  origin: 'Memphis substation arresters over Colossus, recast as a basalt storm fork.',
  muzzle: [0, TIP],
  draw(ctx, s) {
    const { tier, side, time, fire } = s;
    const on = s.active;
    const base = cl(s.build / 0.2), rise = cl((s.build - 0.1) / 0.34), yoke = cl((s.build - 0.42) / 0.18);
    const rod = cl((s.build - 0.52) / 0.2), open = cl((s.build - 0.7) / 0.16), lamp = cl((s.build - 0.84) / 0.16);
    const live = on && lamp > 0.85, recoil = fire > 0.4 ? 1 : 0;
    const spark = mix(DEAD, fire > 0.5 && on ? WHITE : YELLOW, lamp * (on ? 1 : 0.22));
    const full = tier >= 3 ? 8 : 7;
    const half = Math.max(3, Math.round(full * (0.38 + 0.62 * base)));
    const courses = Math.round(rise * (tier >= 5 ? 9 : tier >= 4 ? 8 : tier >= 3 ? 7 : 5));
    const top = -1 - courses, flareN = tier >= 3 ? Math.min(4, courses) : 0;
    const cy = top - 2 + Math.round((1 - yoke) * 3) + recoil, tipY = TIP + recoil;

    px(ctx, -half, -1, half, 1, SH); px(ctx, 0, -1, half + 1, 1, SL);
    px(ctx, -half, 0, half, 1, SL); px(ctx, 0, 0, half + 1, 1, SB);
    px(ctx, -half, 1, half, 1, SB); px(ctx, 0, 1, half + 1, 1, SD);
    px(ctx, -half - 1, -1, 1, 4, INK); px(ctx, half + 1, -1, 1, 4, INK);
    px(ctx, -half, 2, half * 2 + 1, 1, INK);

    if (tier >= 6 && base > 0.55) {
      const nh = Math.round(3 * base);
      for (const sx of [-1, 1]) {
        const nx = sx * (half - 1);
        px(ctx, nx, -1 - nh, 1, nh, sx < 0 ? SH : SD);
        px(ctx, nx - 1, -1 - nh, 1, nh, INK); px(ctx, nx + 1, -1 - nh, 1, nh, INK);
        if (nh === 3) px(ctx, nx, -5, 1, 1, live ? YELLOW : MN);
      }
    }
    if (tier >= 5 && base > 0.75) {
      const hx = -side * 5;
      px(ctx, hx, -4, 1, 2, side < 0 ? HH : HV);
      px(ctx, hx + (hx < 0 ? 1 : -1), -3, 1, 1, INK);
      if (side < 0) px(ctx, hx, -5, 1, 1, HH);
    }
    if (tier === 2 && base > 0.6) {
      px(ctx, side * 2, -3, 1, 2, CT); px(ctx, side * 3, -3, 1, 2, INK);
    }
    if (tier >= 4 && rise > 0.4) {
      const n = Math.round(cl((rise - 0.4) / 0.6) * 3);
      for (let i = 0; i < n; i++) {
        const x = side * (4 + i), y = -3 - i;
        px(ctx, x, y, 1, 2, i ? SB : SL);
        px(ctx, x + side, y, 1, 2, INK);
      }
    }
    if (courses) {
      shaft(ctx, top, courses - flareN, tier >= 3 ? 2 : 1, SH, SL, SD);
      if (flareN) shaft(ctx, -1 - flareN, flareN, 3, SH, SB, SK);
      if (tier >= 3 && top <= -4) { px(ctx, -1, -4, 1, 1, CT); px(ctx, 0, -4, 1, 1, CS); px(ctx, 1, -4, 1, 1, CR); }
      if (tier >= 5 && top <= -7) { px(ctx, -1, -7, 1, 1, CT); px(ctx, 0, -7, 1, 1, CS); px(ctx, 1, -7, 1, 1, CR); }
      if (tier >= 6 && top <= -6) { px(ctx, 1, -6, 1, 1, live ? AMBER : SD); px(ctx, 1, -5, 1, 1, live ? YELLOW : SK); }
      if (tier >= 4 && top <= -8) {
        px(ctx, 0, -8, 1, 1, live ? (tier >= 6 ? WHITE : YELLOW) : mix(DEAD, YELLOW, 0.25));
        if (tier >= 6 && top <= -9) px(ctx, 0, -9, 1, 1, live ? HOT : SD);
        if (live) glow(ctx, 0, -8, tier >= 6 ? 3 : 2, YELLOW, 0.32 + 0.08 * Math.sin(time * 2.4) + fire * 0.35);
      }
    }
    if (tier === 3 && yoke > 0.45) {
      px(ctx, side * 4, cy, 1, 2, CT); px(ctx, side * 5, cy + 1, 1, 1, CR); px(ctx, side * 5, cy, 1, 2, INK);
    }
    if (tier >= 4 && yoke > 0.35) {
      const x = side > 0 ? 4 : -7, y = cy + 1;
      px(ctx, x, y, 4, 1, INK); px(ctx, x, y, 2, 1, CT);
      px(ctx, x, y + 1, 1, 2, INK); px(ctx, x + 3, y + 1, 1, 2, INK);
      px(ctx, x + 1, y + 2, 2, 1, CR); px(ctx, x + 1, y + 1, 1, 1, spark);
      if (side > 0) px(ctx, x + 2, y, 1, 1, live ? WHITE : CT);
      px(ctx, side * 3, y, 1, 1, CS);
    }
    if (tier >= 5 && open > 0.35) {
      const wave = Math.round(Math.sin(time * 3.1 + side));
      const len = Math.max(1, Math.round(open * 3));
      for (let i = 0; i < len; i++) {
        const edge = i === len - 1;
        const cloth = side < 0 ? (i ? HV : HH) : i ? AMBER : YELLOW;
        px(ctx, -side * (4 + i), -9 + (edge ? wave : 0), 1, 1, edge ? INK : tier >= 6 && live && side > 0 && !i ? WHITE : cloth);
      }
    }
    if (yoke > 0.2 && courses) {
      const cw = tier >= 3 ? 7 : 3, x0 = -Math.floor(cw / 2);
      px(ctx, x0, cy, cw, 2, CS); px(ctx, x0, cy, Math.ceil(cw / 2), 1, CT); px(ctx, x0 + cw - 1, cy + 1, 1, 1, CR);
      px(ctx, x0 - 1, cy - 1, cw + 2, 1, INK); px(ctx, x0 - 1, cy, 1, 2, INK); px(ctx, x0 + cw, cy, 1, 2, INK);
      const from = cy - 1, y0 = from + Math.round((tipY - from) * rod), h = from - y0;
      if (h > 0) {
        px(ctx, -1, y0, 1, h, INK); px(ctx, 1, y0, 1, h, INK);
        px(ctx, 0, y0, 1, h, tier >= 6 && live ? HOT : MQ);
        px(ctx, -1, y0, 3, 1, INK); px(ctx, 0, y0, 1, 1, rod > 0.92 ? spark : MN);
      }
      if (tier >= 3 && rod > 0.82 && open > 0) {
        const len = Math.max(1, Math.round(open * (tier >= 5 ? 4 : 3)));
        for (let i = 0; i < len; i++) {
          const y = tipY + 1 + i, left = -(i + 2), right = i + 2;
          px(ctx, left, y, 1, 1, MQ); px(ctx, left - 1, y, 1, 1, INK);
          px(ctx, right, y, 1, 1, MN); px(ctx, right + 1, y, 1, 1, INK);
        }
        if (tier >= 5 && open > 0.8) {
          const x = side * (len + 2);
          px(ctx, x, tipY + len, 1, 1, tier >= 6 && live ? WHITE : x < 0 ? MQ : MN);
          px(ctx, x + side, tipY + len, 1, 1, INK);
        }
      }
      if (live && fire < 0.12 && Math.sin(time * 2.2) > 0.45) px(ctx, 0, TIP - 1, 1, 1, HOT);
    }
    if (live && tier >= 6) {
      const a = time * 1.8;
      px(ctx, Math.round(Math.cos(a) * 3), -7 + Math.round(Math.sin(a) * 2), 1, 1, Math.sin(a) > 0 ? WHITE : YELLOW);
    }
    if (s.build > 0.04 && s.build < 1) px(ctx, Math.floor(time * 14) % 2 ? side * 2 : 0, rise < 1 ? top : yoke < 1 ? cy : tipY, 1, 1, WHITE);
    if (fire > 0.05 && rod > 0.88) {
      px(ctx, -2, TIP, 2, 1, HOT); px(ctx, 1, TIP, 2, 1, fire > 0.45 ? WHITE : HOT); px(ctx, 0, TIP, 1, 1, WHITE);
      if (fire > 0.45) { px(ctx, 0, TIP - 2, 1, 2, WHITE); px(ctx, -1, TIP - 1, 1, 1, YELLOW); px(ctx, 1, TIP - 1, 1, 1, YELLOW); }
      glow(ctx, 0, TIP, fire > 0.45 ? 3 : 2, YELLOW, 0.4 + fire * 0.55);
    }
  },
};

export default turret;
