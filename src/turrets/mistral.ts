import { INK, glow, mix, px, type Ctx } from '../territory';
import type { Turret, TurretState } from './types';

const CORAL = '#ff7868';
const LIGHT = '#ffb09d';
const CREAM = '#fff0c2';
const GOLD = '#f6bd4a';
const GOLD_HI = '#ffe39a';
const ZINC_HI = '#d8c7b1';
const ZINC = '#8b7d72';
const ZINC_DARK = '#3c3742';
const IRON = '#5c5457';
const DARK = '#282531';

const clamp = (value: number): number => Math.max(0, Math.min(1, value));

function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, size = 1): void {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const offset = Math.floor(size / 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    px(ctx, x0 + (x1 - x0) * t - offset, y0 + (y1 - y0) * t - offset, size, size, color);
  }
}

function blade(ctx: Ctx, hubY: number, angle: number, length: number, color: string, tip: string, sail: boolean): void {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const nx = -uy;
  const ny = ux;
  const x = ux * length;
  const y = hubY + uy * length;
  line(ctx, ux, hubY + uy, x, y, INK, 3);
  line(ctx, ux, hubY + uy, x, y, color, 1);
  if (sail) {
    line(ctx, x - nx, y - ny, x + nx, y + ny, INK, 3);
    line(ctx, x - nx, y - ny, x + nx, y + ny, tip, 1);
  } else {
    px(ctx, Math.round(x) - 1, Math.round(y) - 1, 3, 3, INK);
    px(ctx, Math.round(x), Math.round(y), 1, 1, tip);
  }
}

function draw(ctx: Ctx, s: TurretState): void {
  const tier = Math.max(2, Math.min(6, Math.round(s.tier)));
  const build = clamp(s.build);
  const body = clamp((build - 0.06) / 0.3);
  const mast = clamp((build - 0.28) / 0.34);
  const rotor = clamp((build - 0.48) / 0.42);
  const unfold = clamp((build - 0.58) / 0.42);
  const lit = s.active && build > 0.8;
  const core = lit ? CORAL : mix(CORAL, INK, 0.65);
  const coreHi = lit ? (tier >= 6 ? CREAM : LIGHT) : mix(LIGHT, INK, 0.7);

  px(ctx, -9, 2, 19, 2, INK);
  px(ctx, -8, 2, 17, 1, ZINC_DARK);
  px(ctx, -7, 2, 13, 1, IRON);
  px(ctx, -7, 2, 6, 1, ZINC);

  const bodyH = Math.round(body * 5);
  if (bodyH > 0) {
    px(ctx, -8, 1, 17, 1, INK);
    px(ctx, -7, 1, 15, 1, ZINC);
    px(ctx, -7, 1, 7, 1, ZINC_HI);
  }
  for (let i = 0; i < bodyH; i++) {
    const y = -i;
    const half = 7 - Math.floor(i / 2);
    px(ctx, -half, y, half * 2 + 1, 1, INK);
    px(ctx, -half + 1, y, half * 2 - 1, 1, i < 2 ? ZINC : IRON);
    px(ctx, -half + 1, y, half - 2, 1, ZINC_HI);
    px(ctx, 1, y, half - 1, 1, ZINC_DARK);
  }
  if (bodyH === 5) {
    px(ctx, -6, -5, 13, 1, INK);
    px(ctx, -5, -5, 11, 1, ZINC_HI);
    px(ctx, 1, -5, 5, 1, ZINC_DARK);
  }

  const mastH = Math.round(mast * 8);
  if (mastH > 0) {
    const top = -5 - mastH;
    px(ctx, -1, top, 3, mastH + 1, INK);
    px(ctx, 0, top, 1, mastH + 1, ZINC_HI);
    if (tier >= 4 && mastH === 8) {
      px(ctx, -2, -9, 5, 2, INK);
      px(ctx, -1, -9, 3, 1, GOLD);
      px(ctx, -1, -8, 3, 1, ZINC_DARK);
    }
  }

  const ox = s.side * Math.round(2 + 5 * unfold);
  const flutter = build === 1 && Math.sin(s.time * 3 + s.side) > 0.6 ? 1 : 0;
  const oy = -7 + Math.round((1 - unfold) * 5) + flutter;
  if (tier >= 3 && unfold > 0) {
    line(ctx, s.side * 3, -3, ox, oy + 2, INK, 3);
    line(ctx, s.side * 3, -3, ox, oy + 2, IRON, 1);
    px(ctx, ox - 1, oy - 2, 3, 5, INK);
    px(ctx, ox, oy - 1, 1, 3, s.side < 0 ? CORAL : GOLD);
    const flagX = ox + s.side * 2;
    px(ctx, Math.min(ox, flagX), oy - 2, 3, 3, INK);
    px(ctx, ox + s.side, oy - 1, 1, 1, s.side < 0 ? LIGHT : GOLD_HI);
  }
  if (tier >= 5 && unfold > 0.6) {
    px(ctx, ox - 1, oy - 5, 3, 3, INK);
    px(ctx, ox, oy - 4, 1, 1, lit ? (s.side < 0 ? LIGHT : GOLD_HI) : DARK);
    if (lit) glow(ctx, ox, oy - 4, 2, s.side < 0 ? CORAL : GOLD, 0.28);
  }
  if (tier >= 6 && unfold > 0.8) {
    px(ctx, ox - 1, oy - 9, 3, 4, INK);
    px(ctx, ox, oy - 8, 1, 2, lit ? GOLD_HI : ZINC_DARK);
  }

  if (rotor > 0) {
    const hubY = -13 + Math.round((1 - rotor) * 7) + Math.round(s.fire);
    const angle = s.time * (0.75 + tier * 0.12) * s.side + (1 - rotor) * s.side * 1.4 - s.fire * 0.18;
    const count = tier >= 6 ? 6 : tier >= 3 ? 4 : 3;
    const length = Math.max(1, Math.round((tier >= 4 ? 6 : 5) * rotor));
    for (let i = 0; i < count; i++) {
      const color = i % 2 === 0 ? CORAL : ZINC_HI;
      blade(ctx, hubY, angle + i * Math.PI * 2 / count, length, color, tier >= 6 ? GOLD_HI : color, tier >= 5);
    }
    px(ctx, -2, hubY - 2, 5, 5, INK);
    px(ctx, -1, hubY - 1, 3, 3, tier >= 4 ? GOLD : core);
    px(ctx, -1, hubY - 1, 2, 1, coreHi);
    px(ctx, 0, hubY, 1, 1, coreHi);
    if (lit) glow(ctx, 0, hubY, tier >= 6 ? 4 : 2, CORAL, 0.24 + s.fire * 0.2);
  }

  if (tier >= 6 && build > 0.9) {
    for (let i = 0; i < 2; i++) {
      const angle = s.time * 1.4 * s.side + i * Math.PI;
      const x = Math.round(Math.cos(angle) * 5);
      const y = Math.round(-13 + Math.sin(angle) * 3);
      px(ctx, x, y, 1, 1, lit ? (i === 0 ? LIGHT : GOLD_HI) : DARK);
    }
  }

  if (s.fire > 0.05 && lit) {
    const ray = 1 + Math.round(s.fire * 3);
    px(ctx, -ray, -13, ray * 2 + 1, 1, LIGHT);
    px(ctx, 0, -13 - ray, 1, ray * 2 + 1, CREAM);
    px(ctx, -1, -14, 3, 3, CREAM);
    glow(ctx, 0, -13, 3 + Math.round(s.fire * 3), CORAL, 0.35 + s.fire * 0.45);
  }
}

const turret: Turret = {
  name: 'Zinc Zephyr',
  origin: "Paris zinc roofs and iron cresting inspire twin turbines for Mistral's pushback gusts.",
  muzzle: [0, -13],
  draw,
};

export default turret;
