// GLM: the Jade Armillary. Z.ai was born in Beijing, home of the Ancient
// Observatory (1442) and its bronze instruments. Each partner is an armillary
// sphere on a sandstone pad; the sighting tube is charged with a jade lance.
import { type Ctx, glow, INK, mix, px } from '../territory'
import type { Turret, TurretState } from './types'

// Jade and red sandstone inherited from the Mesa Rail Citadel.
const JADE = '#3dffa2', JADE_LIT = '#a8ffd4', JADE_HOT = '#eafff4', CORE_DARK = '#4a5a50', DARK = '#241a2e'
const ROCK_TOP = '#e89a6a', ROCK_LIT = '#c96a45', ROCK_BASE = '#a04a32', ROCK_SHADOW = '#5f2d22', ROCK_DEEP = '#43201a'
// Bronze of the observatory instruments, plus gold for the sixth tier.
const BRONZE_D = '#6b4413', BRONZE = '#9c6d1f', BRONZE_L = '#c9963a', GOLD = '#e8c25a'

// One dressed sandstone terrace, lit from the upper left; dy raises it out of
// the ground while building.
function slab(ctx: Ctx, x: number, y: number, w: number, h: number, dy: number): void {
  px(ctx, x - 1, y - 1 + dy, w + 2, h + 2, INK)
  px(ctx, x, y + dy, w, 1, ROCK_TOP)
  px(ctx, x, y + 1 + dy, w, h - 1, ROCK_BASE)
  px(ctx, x, y + 1 + dy, Math.round(w * .4), h - 1, ROCK_LIT)
  px(ctx, x + w - 2, y + 1 + dy, 2, h - 1, ROCK_SHADOW)
  px(ctx, x + 2, y + h - 1 + dy, 2, 1, ROCK_DEEP)
}

// Pixels of a one-pixel circle of radius r about the sphere centre (0, -16),
// swept clockwise from the top while the armillary assembles; hi lights the
// upper left arc.
function ring(ctx: Ctx, r: number, sweep: number, color: string, hi?: string): void {
  if (sweep <= 0) return
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      if (Math.round(Math.hypot(x, y)) !== r || (Math.atan2(y, x) + Math.PI * 2.5) % (Math.PI * 2) > sweep) continue
      px(ctx, x, -16 + y, 1, 1, hi !== undefined && x < 0 && y < 0 ? hi : color)
    }
}

// Pixels of an ellipse about (0, -16), swept clockwise from the top; rot
// squashes x, spinning the ring about the vertical axis.
function ellipse(ctx: Ctx, rx: number, ry: number, rot: number, sweep: number, color: string): void {
  if (sweep <= 0) return
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * Math.PI * 2
    if ((t + Math.PI / 2) % (Math.PI * 2) > sweep) continue
    const ex = Math.round(Math.cos(t) * rx * rot), ey = Math.round(Math.sin(t) * ry)
    if (Math.hypot(ex, ey) < 1.5) continue
    px(ctx, ex, -16 + ey, 1, 1, color)
  }
}

// A crenellation stub on the parapet, 2 wide and 3 tall.
function merlon(ctx: Ctx, x: number, dy: number, gold: boolean): void {
  px(ctx, x - 1, -14 + dy, 4, 4, INK)
  px(ctx, x, -13 + dy, 2, 1, gold ? GOLD : ROCK_TOP)
  px(ctx, x, -12 + dy, 2, 1, ROCK_BASE)
  px(ctx, x, -11 + dy, 2, 1, ROCK_SHADOW)
}

const turret: Turret = {
  name: 'Jade Armillary',
  origin: "A bronze armillary from Beijing's Ancient Observatory, re-aimed as a jade rail lance.",
  muzzle: [0, -16],
  draw(ctx: Ctx, s: TurretState) {
    const st = (a: number, b: number): number => Math.max(0, Math.min(1, (s.build - a) / (b - a)))
    const light = s.active ? st(.85, 1) : 0
    const pulse = .5 + .5 * Math.sin(s.time * 2.4)
    const side = s.side

    // sixth tier: the gold celestial ring, and a spark riding it
    if (s.tier >= 6) {
      ellipse(ctx, 6, 3, 1, st(.7, .92) * Math.PI * 2, GOLD)
      const ga = s.time * .9
      if (light > 0) px(ctx, Math.round(Math.cos(ga) * 6), -16 + Math.round(Math.sin(ga) * 3), 1, 1, '#fff6cf')
    }

    // the terraced sandstone pad, rising course by course
    slab(ctx, -8, -3, 17, 3, Math.round((1 - st(0, .2)) * 3))
    if (s.build >= .2) slab(ctx, -6, -7, 13, 3, Math.round((1 - st(.2, .4)) * 3))
    if (s.tier >= 5 && s.build > .45)
      for (const wx of [-5, 2]) {
        px(ctx, wx - 1, -7, 4, 3, INK)
        px(ctx, wx, -6, 2, 1, light > .5 ? JADE_LIT : DARK)
        px(ctx, wx, -5, 2, 1, light > .5 ? JADE : DARK)
      }
    if (s.build >= .4) {
      const dy = Math.round((1 - st(.4, .55)) * 2)
      slab(ctx, -4, -10, 9, 2, dy)
      if (s.tier >= 6 && s.build > .5) px(ctx, -4, -10 + dy, 9, 1, GOLD)
      if (s.tier >= 3) {
        merlon(ctx, -5, dy, s.tier >= 6)
        merlon(ctx, 4, dy, s.tier >= 6)
      }
    }

    // the bronze pedestal, sinking back into the pad while it rises
    if (s.build >= .45) {
      const dp = Math.round((1 - st(.45, .6)) * 2)
      px(ctx, -2, -14 + dp, 5, 4, INK)
      px(ctx, -1, -13 + dp, 3, 2, BRONZE)
      px(ctx, -1, -13 + dp, 2, 1, BRONZE_L)
      px(ctx, 1, -12 + dp, 1, 1, BRONZE_D)
    }

    // the sphere: ink outline, bronze meridian ring lit from upper left
    ring(ctx, 4, st(.55, .78) * Math.PI * 2, INK)
    ring(ctx, 3, st(.62, .85) * Math.PI * 2, BRONZE, BRONZE_L)

    // third tier: the equatorial band slides out of the centre
    if (s.tier >= 3 && s.build >= .75) {
      const ew = 2 * Math.round(st(.75, .9) * 2) + 1
      px(ctx, -(ew - 1) / 2, -15, ew, 1, BRONZE_L)
    }

    // the inner ring, spinning up about the vertical axis
    const spin = st(.68, .88)
    if (spin > 0)
      ellipse(ctx, 2, 2, Math.max(.1, Math.abs(Math.cos(s.time * .8 + side))) * spin, Math.PI * 2, BRONZE_L)

    // the jade core: the muzzle
    if (s.build > .8) {
      px(ctx, -1, -17, 2, 2, mix(CORE_DARK, mix(JADE, JADE_HOT, .25 + pulse * .35), light))
      if (light > 0) px(ctx, -1, -17, 1, 1, JADE_HOT)
    }

    // the sighting tube, longer and crystal tipped from the fourth tier
    if (s.build > .78) {
      const len = Math.max(1, Math.round(st(.8, .95) * (s.tier >= 4 ? 3 : 2)))
      const base = 4 - (s.fire * light > .4 ? 1 : 0)
      const tip = base + len - 1
      px(ctx, Math.min(side * (base - 1), side * (tip + 1)), -17, tip - base + 3, 4, INK)
      px(ctx, Math.min(side * base, side * tip), -16, tip - base + 1, 2, BRONZE)
      px(ctx, Math.min(side * base, side * tip), -16, 1, 2, BRONZE_L)
      if (s.tier >= 4 && s.build > .9)
        px(ctx, side > 0 ? tip + 1 : -tip - 2, -17, 2, 2,
          light > 0 ? mix(JADE, JADE_HOT, .35 + pulse * .4) : '#3f5a4c')
    }

    // fifth tier: jade sparks orbiting the sphere
    if (s.tier >= 5 && light > 0)
      for (let k = 0; k < 2; k++) {
        const a = s.time * 1.8 + k * Math.PI + (side < 0 ? Math.PI / 2 : 0)
        px(ctx, Math.round(Math.cos(a) * 5), -16 + Math.round(Math.sin(a) * 4), 1, 1, JADE_LIT)
      }

    // steady breath of the core
    if (light > 0)
      glow(ctx, 0, -16, Math.min(2 + (s.tier - 2) * .6 + pulse, 5), JADE, (.14 + (s.tier - 2) * .045) * light)

    // the lance: one jade bolt through the tube, flash at the fixed muzzle
    const fl = s.fire * light
    if (fl > .01) {
      const bl = 2 + Math.round(fl * 5)
      for (let i = 0; i < bl; i++) px(ctx, side * (1 + i), -16, 1, 2, i % 2 ? JADE_LIT : JADE)
      px(ctx, side > 0 ? 7 : -8, -17, 2, 2, JADE_HOT)
      glow(ctx, 0, -16, Math.min(3 + fl * 2, 5), JADE, .25 + fl * .45)
      if (fl > .6) {
        px(ctx, 0, -19, 1, 1, JADE_HOT)
        px(ctx, 0, -13, 1, 1, JADE_LIT)
        px(ctx, -2, -16, 1, 1, JADE_LIT)
      }
    }
  },
}

export default turret
