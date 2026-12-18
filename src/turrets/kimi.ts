// Kimi K3's paired turret: the Moon Gate, a Beijing courtyard gate rebuilt in ice.
// Left partner wears a crescent finial, the right a pearl. Canvas x -9..9, y -21..3.

import { INK, glow, mix, px } from '../territory'
import type { Ctx } from '../territory'
import type { Turret, TurretState } from './types'

const COLOR = '#7ee2ff', ICE_HI = '#d2f7ff', ICE = '#5fd2f0', ICE_DK = '#4a7ec2'
const STONE_HI = '#6b93c4', STONE = '#2e4a75', STONE_DK = '#16233f', SNOW = '#eef7ff'
const WHITE = '#ffffff', FLASH = '#eafcff', TAU = Math.PI * 2
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))

type Pal = Record<'hi' | 'st' | 'dk' | 'ih' | 'ic' | 'id' | 'sn', string>
const pal = (dim: boolean): Pal => ({
  hi: dim ? mix(STONE_HI, INK, 0.5) : STONE_HI, st: dim ? mix(STONE, INK, 0.5) : STONE,
  dk: dim ? mix(STONE_DK, INK, 0.4) : STONE_DK, ih: dim ? mix(ICE_HI, INK, 0.55) : ICE_HI,
  ic: dim ? mix(ICE, INK, 0.55) : ICE, id: dim ? mix(ICE_DK, INK, 0.5) : ICE_DK,
  sn: dim ? mix(SNOW, INK, 0.45) : SNOW,
})

// The gate ring, swept from the keystone down both sides as cover runs 0..1.
function ring(ctx: Ctx, cover: number, p: Pal): void {
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      const d = Math.hypot(dx, dy)
      if (d < 3.4 || d > 5.8) continue
      const a = Math.atan2(dy, dx) + Math.PI / 2
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > cover * Math.PI) continue
      px(ctx, dx, -9 + dy, 1, 1, d > 4.7 ? INK : dx + dy < -1 ? p.ih : dx + dy > 1 ? p.id : p.ic)
    }
  }
}

// Terraced plinth spreading from the footprint; ice inlay marks the partner.
function base(ctx: Ctx, bw: number, side: -1 | 1, p: Pal): void {
  px(ctx, -bw + 1, 0, bw * 2 - 1, 1, p.st)
  px(ctx, -bw + 1, 0, 1, 1, p.hi)
  px(ctx, bw - 1, 0, 1, 1, p.dk)
  px(ctx, -bw + 2, 0, 2, 1, p.sn)
  px(ctx, -bw, 1, bw * 2 + 1, 1, p.dk)
  for (const x of [-bw, bw]) px(ctx, x, 1, 1, 1, INK)
  if (bw >= 7) {
    px(ctx, side < 0 ? -3 : 2, 0, 1, 1, side < 0 ? p.ih : p.ic)
    px(ctx, side < 0 ? -2 : 3, 0, 1, 1, side < 0 ? p.ic : p.ih)
  }
}

// Gate posts rising from the plinth; tier 3 adds footings and outer frost shards.
function pillars(ctx: Ctx, rows: number, tier: number, p: Pal): void {
  if (tier >= 3 && rows >= 2) {
    px(ctx, -8, -2, 5, 2, p.dk)
    px(ctx, 4, -2, 5, 2, p.dk)
  }
  for (let i = 0; i < rows; i++) {
    const y = -1 - i
    px(ctx, -7, y, 1, 1, INK)
    px(ctx, -6, y, 1, 1, p.hi)
    px(ctx, -5, y, 1, 1, p.st)
    px(ctx, 5, y, 1, 1, p.st)
    px(ctx, 6, y, 1, 1, p.dk)
    px(ctx, 7, y, 1, 1, INK)
  }
  if (tier >= 3 && rows >= 7) {
    px(ctx, -8, -7, 1, 1, p.ih)
    px(ctx, -8, -6, 1, 2, p.ic)
    px(ctx, 8, -7, 1, 1, p.ih)
    px(ctx, 8, -6, 1, 2, p.ic)
  }
}

// Pavilion roof unfolding from the centre; crescent finial left, pearl right.
function roof(ctx: Ctx, side: -1 | 1, rp: number, lit: boolean, t: number, p: Pal): void {
  const ew = Math.round(7 * rp)
  if (ew > 0) {
    px(ctx, -ew, -17, ew * 2 + 1, 1, p.st)
    px(ctx, -ew, -17, Math.min(3, ew), 1, p.sn)
    px(ctx, -ew, -16, ew * 2 + 1, 1, p.dk)
    px(ctx, -ew, -16, Math.min(2, ew), 1, p.st)
    px(ctx, 1 - ew, -15, (ew - 1) * 2 + 1, 1, INK)
  }
  const rw = Math.round(3 * rp)
  if (rw > 0) px(ctx, -rw, -18, rw * 2 + 1, 1, p.dk)
  if (rp < 1) return
  px(ctx, -9, -17, 2, 1, INK)
  px(ctx, 8, -17, 2, 1, INK)
  px(ctx, -4, -18, 1, 1, INK)
  px(ctx, 4, -18, 1, 1, INK)
  px(ctx, -1, -19, side < 0 ? 1 : 2, 1, p.ic)
  px(ctx, side < 0 ? 0 : -1, -20, side < 0 ? 1 : 2, 1, p.ih)
  if (lit) glow(ctx, 0, -19, 1, COLOR, 0.3 + 0.1 * Math.sin(t * 2.7))
}

// Tier 5 ice lantern swaying from the outer eave corner.
function lantern(ctx: Ctx, side: -1 | 1, lit: boolean, t: number, p: Pal): void {
  const x0 = side * (6 + Math.round(0.5 + 0.5 * Math.sin(t * 2.5)))
  px(ctx, x0, -15, 1, 1, INK)
  px(ctx, x0 - 1, -14, 3, 1, INK)
  px(ctx, x0 - 1, -13, 3, 1, p.ic)
  px(ctx, x0, -13, 1, 1, lit ? WHITE : p.id)
  px(ctx, x0, -12, 1, 1, INK)
  if (lit) glow(ctx, x0, -13, 2, COLOR, 0.3 + 0.12 * Math.sin(t * 3.1))
}

// Tier 5 frost motes orbiting the gate, passing behind the roof.
function motes(ctx: Ctx, s: TurretState): void {
  const n = s.tier >= 6 ? 4 : 2
  for (let i = 0; i < n; i++) {
    const a = s.time * 1.4 + (i * TAU) / n + s.side * 0.7
    const x = Math.round(Math.cos(a) * 7)
    const y = -9 + Math.round(Math.sin(a) * 6)
    px(ctx, x, y, 1, 1, ICE_HI)
    if (s.tier >= 6) glow(ctx, x, y, 1.5, COLOR, 0.3)
  }
}

// The frost orb at the gate's heart, bobbing; tier 3 grows it into a star.
function orb(ctx: Ctx, s: TurretState, lit: boolean, op: number, p: Pal): void {
  const y = -9 + Math.round(Math.sin(s.time * 2.2) * 0.8)
  px(ctx, 0, y - 1, 1, 1, p.ih)
  px(ctx, 0, y, 1, 1, s.tier >= 3 && lit ? WHITE : p.ic)
  if (s.tier >= 3) {
    px(ctx, -1, y, 1, 1, p.ic)
    px(ctx, 1, y, 1, 1, p.ic)
    px(ctx, 0, y + 1, 1, 1, p.id)
  }
  if (lit) glow(ctx, 0, y, s.tier >= 3 ? 3 : 2, COLOR, (0.4 + 0.2 * Math.sin(s.time * 2.3) + (s.tier >= 6 ? 0.15 : 0)) * op)
}

function draw(ctx: Ctx, s: TurretState): void {
  const p = pal(!s.active)
  const b = clamp01(s.build)
  const lit = s.active && b > 0.9
  ctx.save()
  ctx.translate(0, Math.round(s.fire * 1.5))
  if (lit && s.tier >= 6) glow(ctx, 0, -9, 8, COLOR, 0.14 + 0.05 * Math.sin(s.time * 1.8))
  base(ctx, 3 + Math.round(5 * clamp01(b / 0.25)), s.side, p)
  const rows = Math.round(8 * clamp01((b - 0.25) / 0.3))
  if (rows > 0) pillars(ctx, rows, s.tier, p)
  const cover = clamp01((b - 0.5) / 0.3)
  if (cover > 0) ring(ctx, cover, p)
  if (lit && s.tier >= 5) motes(ctx, s)
  const rp = clamp01((b - 0.72) / 0.16)
  if (s.tier >= 4 && rp > 0) {
    roof(ctx, s.side, rp, lit, s.time, p)
    if (s.tier >= 5 && rp >= 1) lantern(ctx, s.side, lit, s.time, p)
  }
  const op = clamp01((b - 0.85) / 0.15)
  if (op > 0) orb(ctx, s, lit, op, p)
  if (s.fire > 0) {
    glow(ctx, 0, -9, 2 + 3 * s.fire, FLASH, s.fire)
    px(ctx, -1, -10, 2, 2, WHITE)
  }
  ctx.restore()
}

const kimi: Turret = { name: 'Moon Gate', origin: 'Moonshot frost light, focused through a moon gate from a Beijing courtyard garden.', muzzle: [0, -9], draw }
export default kimi
