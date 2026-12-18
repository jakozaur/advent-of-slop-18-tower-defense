import { INK, glow, mix, px, type Ctx } from '../territory';
import type { Turret } from './types';

const COLOR = '#ff4fd8';
const [OBS_HI, OBS_LIT, OBS_BASE, OBS_DARK, OBS_DEEP] = ['#a68fc2', '#786394', '#524069', '#362947', '#241b30'] as const;
const [BRASS_HI, BRASS_MID, BRASS_DARK] = ['#d68ba0', '#8f4a63', '#4d273b'] as const;
const [MAGMA_DEEP, MAGMA_MID, MAGMA_PINK, LAVA_ORANGE, LAVA_GOLD, CORE_WHITE] = ['#8a145c', '#d92399', '#ff9ef0', '#ff5e2b', '#ffb83d', '#fff2fb'] as const;
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number): number => 1 - (1 - t) * (1 - t);

function flame(ctx: Ctx, x: number, baseY: number, h: number, ph: number, gold: boolean): void {
  const sway = Math.round(Math.sin(ph) * 0.6);
  for (let i = 0; i < h; i++) {
    if (baseY - i < -21) continue;
    const c = i === 0 ? CORE_WHITE : i === 1 ? (gold ? LAVA_GOLD : LAVA_ORANGE) : i === h - 1 ? MAGMA_PINK : COLOR;
    px(ctx, Math.max(-9, Math.min(9, x + (i === h - 1 ? sway : 0))), baseY - i, 1, 1, c);
  }
}

function brassBar(ctx: Ctx, x: number, y: number, w: number): void {
  const l = Math.ceil(w * 0.4), m = Math.max(1, Math.floor(w * 0.2));
  px(ctx, x, y, l, 1, BRASS_HI); px(ctx, x + l, y, m, 1, BRASS_MID); px(ctx, x + l + m, y, w - l - m, 1, BRASS_DARK);
}

const turret: Turret = {
  name: 'Gasholder Flare',
  origin: "King's Cross Victorian iron gasholders reimagined as twin neon wildfire kilns.",
  muzzle: [0, -13],
  draw(ctx, s) {
    const tier = Math.max(2, Math.min(6, Math.round(s.tier))), build = clamp(s.build);
    const [out, inn] = [s.side, -s.side], phase = s.time * 3.2 + (out < 0 ? 0 : Math.PI);
    const pulse = 0.5 + 0.5 * Math.sin(phase), fast = 0.5 + 0.5 * Math.sin(s.time * 6.4 + (out < 0 ? 0 : 1.7));
    const fire = s.active ? clamp(s.fire) : 0;
    const pBase = ease(clamp(build / 0.28)), pCol = ease(clamp((build - 0.18) / 0.36)), pFit = ease(clamp((build - 0.34) / 0.30));
    const pBell = ease(clamp((build - 0.40) / 0.42)), pCrown = ease(clamp((build - 0.62) / 0.28));
    const pLit = s.active ? ease(clamp((build - 0.76) / 0.24)) : 0;
    const spark = pLit > 0 ? mix(COLOR, CORE_WHITE, fast * 0.4 + fire * 0.6) : '#46223a';
    const lava = pLit > 0 ? mix(LAVA_ORANGE, LAVA_GOLD, pulse * 0.5 + fire * 0.5) : '#3a1d2d';

    // 1. Telescoping central gasometer bell (x: -3..3) emerging from inside the masonry tank
    if (pBell > 0.04) {
      const bellTop = Math.round(-4 - pBell * 12), chY = bellTop + 1, boY = bellTop + 7;
      if (boY <= -4) {
        const bh = Math.min(5, -3 - boY);
        px(ctx, -3, boY, 7, bh, INK);
        for (const [bx, c] of [[-2, OBS_HI], [-1, OBS_LIT], [0, OBS_BASE], [1, OBS_DARK], [2, OBS_DEEP]] as const) px(ctx, bx, boY, 1, bh, c);
        if (boY + 1 <= -4) brassBar(ctx, -2, boY + 1, 5);
        if (boY + 3 <= -4) for (const sx of tier >= 3 ? [-2, 0, 2] : [0]) px(ctx, sx, boY + 2, 1, 2, pLit > 0.3 ? lava : '#301a2a');
      }
      if (chY <= -5) {
        const ch = Math.min(5, -4 - chY);
        px(ctx, -3, chY - 1, 7, ch + 2, INK);
        if (pLit > 0.05) {
          const midC = mix(MAGMA_MID, COLOR, pLit);
          px(ctx, -2, chY, 5, ch, mix(MAGMA_DEEP, MAGMA_MID, pLit * (0.6 + pulse * 0.4)));
          if (ch >= 3) {
            px(ctx, -2, chY + 1, 5, ch - 2, midC); px(ctx, -1, chY, 3, ch, midC);
            px(ctx, -1, chY + 1, 3, Math.min(3, ch - 2), mix(out < 0 ? MAGMA_PINK : LAVA_ORANGE, CORE_WHITE, fire * 0.6 + fast * 0.25));
            px(ctx, 0, chY + 2, 1, 1, pLit > 0.5 || fire > 0.2 ? CORE_WHITE : MAGMA_PINK);
          }
          if (ch === 5) px(ctx, out < 0 ? -1 : 1, chY + 4 - (Math.floor(s.time * 5 + (out < 0 ? 0 : 2)) % 5), 1, 1, CORE_WHITE);
        } else {
          px(ctx, -2, chY, 5, ch, '#2b1630'); px(ctx, -2, chY, 1, 1, OBS_LIT);
          if (ch >= 3) { px(ctx, -1, chY + 1, 3, ch - 2, '#3d1d40'); px(ctx, 0, chY + 2, 1, 1, '#5c2448'); }
        }
        if (chY + 5 <= -4) { px(ctx, -3, chY + 5, 7, 1, INK); brassBar(ctx, -2, chY + 5, 5); }
      }
      const capY = bellTop + (build >= 1 && fire > 0.45 ? -1 : 0);
      px(ctx, -2, capY - 1, 5, 1, INK); px(ctx, -3, capY, 7, 1, INK); brassBar(ctx, -2, capY, 5);
      if (fire > 0.3) px(ctx, -2, capY, 2, 1, MAGMA_PINK);
    }

    // 2. Masonry foundation tank centered at (0, 0), rising from sunken pit at build=0 to y: -4..1
    const tankH = Math.max(2, Math.round(2 + pBase * 4)), tankTop = 2 - tankH;
    px(ctx, -7, tankTop, 15, tankH, INK);
    if (tankH >= 3) {
      px(ctx, -6, tankTop + 1, 13, tankH - 2, OBS_BASE); px(ctx, -6, tankTop + 1, 4, tankH - 2, OBS_LIT);
      px(ctx, -6, tankTop + 1, 2, 1, OBS_HI); px(ctx, 2, tankTop + 1, 4, tankH - 2, OBS_DARK); px(ctx, 5, tankTop + 1, 2, tankH - 2, OBS_DEEP);
    } else {
      px(ctx, -6, 0, 13, 1, OBS_BASE); px(ctx, -6, 0, 3, 1, OBS_LIT); px(ctx, 3, 0, 4, 1, OBS_DARK);
      if (s.active) { px(ctx, -3, 0, 7, 1, MAGMA_DEEP); px(ctx, -1, 0, 3, 1, pulse > 0.5 ? COLOR : MAGMA_MID); }
    }
    if (tankH >= 5) {
      brassBar(ctx, -6, -3, 13); px(ctx, -3, -2, 7, 2, INK);
      const grate = pLit <= 0 ? '#2b182e' : tier >= 6 ? (fast > 0.4 ? CORE_WHITE : LAVA_GOLD) : tier >= 4 ? spark : OBS_DEEP;
      px(ctx, -2, -2, 1, 2, grate); px(ctx, 0, -2, 1, 2, tier >= 4 && pLit > 0 ? lava : grate); px(ctx, 2, -2, 1, 2, grate);
    }

    // 3. Twin Victorian cast-iron guide columns (x: ±6) with open-air frame gap at x: ±4
    const colTop = Math.round(-4 + ((tier >= 5 ? -17 : tier >= 3 ? -16 : -15) + 4) * pCol);
    if (pCol > 0.05) {
      const colH = -3 - colTop;
      px(ctx, -7, colTop - 1, 3, colH + 1, INK); px(ctx, -6, colTop, 1, colH, OBS_HI);
      px(ctx, 5, colTop - 1, 3, colH + 1, INK); px(ctx, 6, colTop, 1, colH, OBS_DARK);
      if (tier >= 5 && pLit > 0.2) for (let y = colTop + 2; y <= -5; y += 2) { px(ctx, -6, y, 1, 1, fast > 0.5 ? MAGMA_PINK : COLOR); px(ctx, 6, y, 1, 1, COLOR); }
      for (const ry of [-6, -10, -14]) if (ry >= colTop + 1) { px(ctx, -6, ry, 1, 1, BRASS_HI); px(ctx, 6, ry, 1, 1, BRASS_DARK); }
      if (tier >= 3 && colTop <= -13) { px(ctx, -4, -14, 1, 1, BRASS_HI); px(ctx, -4, -11, 1, 1, BRASS_MID); px(ctx, 4, -14, 1, 1, BRASS_MID); px(ctx, 4, -11, 1, 1, BRASS_DARK); }
    }

    // 4. Asymmetric partner fittings (outer siphon pipe, inner twin-sync coupler, tier 4+ pilot braziers)
    if (pFit > 0.1) {
      const reach = pFit > 0.6 ? 8 : 7, ox = out * reach, ix = inn * reach;
      px(ctx, ox + (out < 0 ? -1 : 0), -10, 2, 7, INK); px(ctx, ox, -9, 1, 5, out < 0 ? BRASS_HI : BRASS_DARK);
      px(ctx, ox, -7, 1, 1, pLit > 0.3 ? (out < 0 ? LAVA_GOLD : MAGMA_PINK) : OBS_DARK);
      px(ctx, ix + (inn < 0 ? -1 : 0), -8, 2, 4, INK); px(ctx, ix, -7, 1, 2, inn < 0 ? BRASS_HI : BRASS_MID);
      if (pLit > 0.3) px(ctx, ix, -6, 1, 1, Math.sin(s.time * 4.5 + (out < 0 ? 0 : Math.PI)) > 0 ? CORE_WHITE : COLOR);
      if (tier >= 4 && pFit > 0.5) for (const sx of [-8, 8]) {
        px(ctx, sx - 1, -12, 3, 3, INK); px(ctx, sx, -11, 1, 1, sx < 0 ? BRASS_HI : BRASS_DARK); px(ctx, sx, -12, 1, 1, pLit > 0.3 ? lava : OBS_DARK);
        if (pLit > 0.4) { flame(ctx, sx, -13, tier >= 5 ? 3 : 2, s.time * 5.6 + sx, sx > 0); glow(ctx, sx, -14, 1, LAVA_ORANGE, 0.4 + fire * 0.4); }
      }
    }

    // 5. Crown architecture: partner finials, tier 3+ Victorian arch, tier 5+ collector horns, tier 6 prisms & plume
    if (pCrown > 0.15 && pCol > 0.85) {
      if (tier >= 3) { px(ctx, -5, -18, 11, 2, INK); brassBar(ctx, -4, -17, 9); px(ctx, -2, -18, 5, 1, pLit > 0.3 ? (fire > 0.25 ? MAGMA_PINK : BRASS_HI) : OBS_LIT); }
      if (tier >= 5) {
        px(ctx, -6, -19, 3, 2, INK); px(ctx, -5, -19, 1, 2, OBS_HI); px(ctx, -4, -18, 1, 1, BRASS_HI);
        px(ctx, 4, -19, 3, 2, INK); px(ctx, 5, -19, 1, 2, OBS_DARK); px(ctx, 4, -18, 1, 1, BRASS_MID);
        px(ctx, out * 5, -19, 1, 1, out < 0 ? BRASS_HI : BRASS_MID); px(ctx, inn * 5, -20, 1, 1, INK); px(ctx, inn * 5, -19, 1, 1, pLit > 0.3 ? spark : BRASS_HI);
      } else {
        px(ctx, out < 0 ? -7 : 5, colTop - 2, 3, 2, INK); px(ctx, out * 6, colTop - 1, 1, 1, out < 0 ? BRASS_HI : BRASS_DARK);
        px(ctx, inn * 6, colTop - 2, 1, 2, INK); px(ctx, inn * 6, colTop - 1, 1, 1, pLit > 0.3 ? spark : inn < 0 ? BRASS_HI : BRASS_MID);
      }
      if (tier >= 6) {
        px(ctx, -1, -20, 3, 3, INK); px(ctx, 0, -19, 1, 2, BRASS_HI);
        const bob = pLit > 0 && Math.sin(s.time * 2.8) > 0 ? -1 : 0;
        for (const [pxX, by, hi] of [[-8, -19 + bob, OBS_HI], [8, -20 - bob, OBS_DARK]] as const) {
          px(ctx, pxX - 1, by + 1, 3, 1, INK); px(ctx, pxX, by, 1, 3, INK); px(ctx, pxX, by + 1, 1, 1, pLit > 0.3 ? spark : hi);
          if (pLit > 0.4 && fast > 0.35) px(ctx, pxX < 0 ? -7 : 7, -16, 1, 1, MAGMA_PINK);
        }
        if (pLit > 0.4) flame(ctx, 0, -19, 3, s.time * 6.2 + phase, out > 0);
      }
    }

    // 6. Construction spark, orbiting motes, rising ember, firing starburst & glow at fixed muzzle [0, -13]
    if (build > 0.05 && build < 0.96 && s.active) px(ctx, Math.round(Math.sin(build * 22 + s.time * 8) * 5), Math.max(-18, Math.round(-1 - build * 14)), 1, 1, build > 0.78 ? CORE_WHITE : LAVA_GOLD);
    if (pLit > 0.1) {
      const n = tier >= 6 ? 3 : tier >= 5 ? 2 : 0;
      for (let i = 0; i < n; i++) {
        const a = s.time * 3.1 + (i * Math.PI * 2) / n + (out < 0 ? 0 : 1);
        px(ctx, Math.round(Math.cos(a) * 5), -13 + Math.round(Math.sin(a) * 2), 1, 1, i === 0 ? LAVA_GOLD : MAGMA_PINK);
      }
      const life = (s.time * 0.75 + (out < 0 ? 0 : 0.5)) % 1, ey = Math.round(-16 - life * 5);
      if (ey >= -21) px(ctx, Math.round(Math.sin(phase + life * 4) * 2), ey, 1, 1, life < 0.5 ? LAVA_GOLD : COLOR);
      if (fire > 0.12) {
        const ray = Math.min(6, Math.round(2 + fire * 4)), core = Math.max(1, ray - 2), d = Math.max(1, Math.round(ray * 0.6));
        px(ctx, -ray, -13, ray * 2 + 1, 1, MAGMA_PINK); px(ctx, 0, -13 - ray, 1, ray * 2 + 1, MAGMA_PINK);
        px(ctx, -core, -13, core * 2 + 1, 1, CORE_WHITE); px(ctx, 0, -13 - core, 1, core * 2 + 1, CORE_WHITE);
        px(ctx, -d, -13 - d, 1, 1, LAVA_GOLD); px(ctx, d, -13 - d, 1, 1, LAVA_GOLD); px(ctx, -d, -13 + d, 1, 1, COLOR); px(ctx, d, -13 + d, 1, 1, COLOR);
      }
      const r = Math.min(7, 2 + Math.floor(tier / 2) + Math.round(fire * 3)), str = Math.min(1, (0.35 + tier * 0.07) * pLit + fire * 0.45);
      glow(ctx, 0, -13, r, COLOR, str);
      if (fire > 0.25 || tier >= 5) glow(ctx, 0, -13, Math.max(1, r - 2), LAVA_ORANGE, str * 0.55);
    }
  },
};

export default turret;
