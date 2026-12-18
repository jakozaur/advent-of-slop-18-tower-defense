// DeepSeek: the Moonpool Lantern. West Lake's moon-window stone lanterns,
// rebuilt as a pair of gate sentries. The candle is gone; a mint pulse core
// burns in the round window and every shot rings out across the water.

import { INK, glow, mix, px, type Ctx } from '../territory'
import type { Turret, TurretState } from './types'

// Signature pulse mint, the pagoda jewel's own green.
const C = '#3df2c4', HI = '#eefffb', LIT = '#a6ffe6', MID = '#2ad0ab', DEEP = '#0f7f6c', JADE = '#8ff5dc'
// Wet stone, glazed tile, gold.
const SH = '#b9cfc4', SM = '#7f9d90', SS = '#4c6c62'
const TH = '#7cf0cd', TM = '#27bd9c', TS = '#148575', TD = '#0b4f4c'
const GH = '#fff0b0', G = '#f0c463', GS = '#a97c33'

const cl = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v)
const at = (v: number, a: number, b: number): number => cl((v - a) / (b - a))
const dim = (c: string, k = 0.45): string => mix(c, INK, k)

/** Glow clamped so its diamond never leaves the turret's drawing box. */
function glowIn(ctx: Ctx, x: number, y: number, r: number, color: string, strength: number): void {
  const rr = Math.floor(Math.min(r, 9 - Math.abs(x), y + 21, 3 - y))
  if (rr >= 1) glow(ctx, x, y, rr, color, strength)
}

/** One stone course: ink rim, lit left half, shadowed right edge. */
function course(ctx: Ctx, y: number, half: number, hi: string, mid: string, sh: string): void {
  px(ctx, -half - 1, y, half * 2 + 3, 1, INK)
  px(ctx, -half, y, half * 2 + 1, 1, mid)
  px(ctx, -half, y, half + 1, 1, hi)
  px(ctx, half - 1, y, 2, 1, sh)
}

/** A flared roof. Rows run ridge first, eave last; the eave is laid first and
 *  the courses rise from it, so the roof never floats free of the body. */
function roof(ctx: Ctx, rows: readonly (readonly [number, number])[], p: number, hi: string, mid: string, sh: string, gold: string | null): void {
  rows.forEach(([y, half], i) => {
    const g = at(p, (rows.length - 1 - i) * 0.08, (rows.length - 1 - i) * 0.08 + 0.5)
    if (g <= 0) return
    const hw = Math.max(1, Math.round(half * (0.3 + 0.7 * g)))
    px(ctx, -hw - 1, y, hw * 2 + 3, 1, INK)
    px(ctx, -hw, y, hw * 2 + 1, 1, mid)
    px(ctx, -hw, y, hw, 1, hi)
    px(ctx, hw - 1, y, 2, 1, sh)
    if (gold !== null && i === rows.length - 1 && p > 0.9) {
      px(ctx, -hw, y, 2, 1, gold)
      px(ctx, hw - 2, y, 2, 1, gold)
    }
  })
  if (p < 0.9 || gold === null) return
  const eave = rows[rows.length - 1]!
  for (const d of [-1, 1] as const) px(ctx, d * (eave[1] + 1), eave[0] - 1, 1, 1, gold)
}

const ROOF: readonly (readonly [number, number])[] = [[-15, 2], [-14, 4], [-13, 5], [-12, 6], [-11, 7]]
const ROOF_GLAZED: readonly (readonly [number, number])[] = [[-15, 2], [-14, 4], [-13, 6], [-12, 7], [-11, 8]]

function draw(ctx: Ctx, s: TurretState): void {
  const { side } = s
  const tier = Math.max(2, Math.min(6, Math.round(s.tier)))
  const on = s.active
  const b = cl(s.build)
  const t = s.time
  const f = cl(s.fire)
  const trim = tier >= 3
  const glazed = tier >= 5
  const beat = 0.5 + 0.5 * Math.sin(t * 2.4)

  // Each part owns a slot in the build timeline.
  const P = (a: number, z: number): number => at(b, a, z)
  const pBase = P(0, 0.14), pPost = P(0.1, 0.34), pBody = P(0.26, 0.58)
  const pRoof = P(0.56, 0.88), pArm = P(0.62, 0.9), pUp = P(0.84, 0.95), pCore = P(0.8, 1)

  // Dormant stone keeps its form; only the lights go out.
  const sHi = on ? SH : dim(SH, 0.34), sMid = on ? SM : dim(SM, 0.3), sSh = on ? SS : dim(SS, 0.24)
  const tHi = glazed ? TH : TM, tMid = glazed ? TM : TS, tSh = glazed ? TS : TD

  ctx.save()
  ctx.translate(0, Math.round(f))

  // Survey outline while the stone is still in the yard.
  if (b < 0.45) {
    const ghost = mix(C, INK, 0.82)
    const k = Math.floor(t * 4)
    for (let y = -14; y <= 1; y += 2) {
      if ((y + k) % 6 === 0) continue
      px(ctx, -6, y, 1, 1, ghost)
      px(ctx, 6, y, 1, 1, ghost)
    }
  }

  // Plinth: the slab is always down, the courses stack onto it. Each partner
  // sets its own stone: a jade inlay left, a gold stud right.
  course(ctx, 1, 6, sHi, sMid, sSh)
  if (pBase > 0.45) course(ctx, 0, 5, sHi, sMid, sSh)
  if (pBase > 0.85) course(ctx, -1, 4, sHi, sMid, sSh)
  if (trim) { px(ctx, -4, 1, 2, 1, GS); px(ctx, 3, 1, 2, 1, GS) }
  px(ctx, side * 5, 1, 1, 1, on ? (side < 0 ? JADE : G) : dim(side < 0 ? JADE : G, 0.5))

  // Post: a slim column that grows out of the deck.
  const ph = Math.round(3 * pPost)
  if (ph > 0) {
    const top = -2 - (ph - 1)
    px(ctx, -2, top, 1, ph, INK); px(ctx, 2, top, 1, ph, INK)
    px(ctx, -1, top, 3, ph, sMid)
    px(ctx, -1, top, 1, ph, sHi); px(ctx, 1, top, 1, ph, sSh)
  }

  // Body: a stone light box that rises, then opens its moon window.
  const bh = Math.round(6 * pBody)
  if (bh > 0) {
    const top = -5 - (bh - 1)
    px(ctx, -5, top, 1, bh, INK); px(ctx, 5, top, 1, bh, INK)
    px(ctx, -4, top, 9, bh, sMid)
    px(ctx, -4, top, 4, bh, sHi)
    px(ctx, 2, top, 3, bh, sSh)
  }

  // Moon window: a rounded 5 by 5 frame around the pulse core at the muzzle.
  if (pBody > 0.7) {
    px(ctx, -1, -10, 3, 1, INK); px(ctx, -1, -6, 3, 1, INK)
    px(ctx, -2, -9, 1, 3, INK); px(ctx, 2, -9, 1, 3, INK)
    px(ctx, -1, -9, 3, 3, glazed && on ? mix(DEEP, side < 0 ? '#ffd98e' : '#fff6d8', 0.34) : dim(DEEP, on ? 0.5 : 0.64))
    if (pCore > 0.25) {
      const core = on ? MID : dim(DEEP, 0.28)
      const hot = on ? (f > 0.25 || beat > 0.45 ? HI : LIT) : dim(DEEP, 0.08)
      px(ctx, 0, -8, 1, 1, hot)
      if (pCore > 0.55) {
        px(ctx, -1, -8, 1, 1, core); px(ctx, 1, -8, 1, 1, core)
        px(ctx, 0, -9, 1, 1, core); px(ctx, 0, -7, 1, 1, core)
      }
      if (on && pCore > 0.7) glowIn(ctx, 0, -8, 2 + tier * 0.6 + f * 5, C, (0.14 + tier * 0.03 + f * 0.5) * (0.7 + beat * 0.3))
      // Gilded beads: four at the corners, then a lintel and a sill.
      if (trim) for (const [bx, by] of [[-3, -10], [3, -10], [-3, -6], [3, -6]] as const) px(ctx, bx, by, 1, 1, GS)
      if (tier >= 4) { px(ctx, -1, -11, 3, 1, GS); px(ctx, -1, -5, 3, 1, GS) }
      if (glazed) px(ctx, -1, -10, 3, 1, G)
    }
  }

  // Main roof: ridge at -15, eave at -11 overhanging the body. Glazing
  // widens the eave by a pixel and gilds the upturned tips.
  roof(ctx, glazed ? ROOF_GLAZED : ROOF, pRoof, tHi, tMid, tSh, trim ? G : null)
  if (pRoof > 0.9 && trim && tier < 6) { px(ctx, -1, -15, 3, 1, G); px(ctx, 0, -15, 1, 1, GH) }

  // Tier six stacks a second, narrower roof, its eave overhanging the ridge.
  if (tier >= 6) {
    roof(ctx, [[-17, 2], [-16, 4]], pUp, tHi, tMid, tSh, G)
    if (pUp > 0.9) px(ctx, -1, -17, 3, 1, G)
  }

  // Finial: a stone bead and the pulse spark above it.
  const fy = tier >= 6 ? -18 : -16
  if (pCore > 0.5) {
    px(ctx, -2, fy, 1, 1, INK); px(ctx, 2, fy, 1, 1, INK)
    px(ctx, -1, fy, 3, 1, trim ? G : sMid)
    px(ctx, -1, fy, 1, 1, trim ? GH : sHi)
    const flick = Math.sin(t * 3.1) > (tier >= 6 ? -0.8 : 0.1)
    px(ctx, 0, fy - 1, 1, 1, on && flick ? HI : dim(HI, 0.5))
  }

  // The partners hang different charms off their outer eave, clear of the
  // stone: left keeps a jade bi disc, the moon ring; right rings a gold bell.
  if (tier >= 4 && pArm > 0.25) {
    const ox = side * 8
    const oy = -12 + Math.round((1 - pArm) * 4)
    const sway = on ? -side * Math.abs(Math.round(Math.sin(t * 1.4 + side * 1.9) * 0.7)) : 0
    const jade = on ? JADE : dim(JADE, 0.55)
    const goldHi = on ? GH : dim(GH, 0.55)
    const goldMid = on ? G : dim(G, 0.55)
    px(ctx, ox, -13, 1, Math.max(1, oy + 13), on ? GS : dim(GS, 0.3))
    if (side < 0) {
      px(ctx, ox - 1 + sway, oy, 3, 1, jade)
      px(ctx, ox - 1 + sway, oy + 1, 1, 1, jade); px(ctx, ox + 1 + sway, oy + 1, 1, 1, jade)
      px(ctx, ox - 1 + sway, oy + 2, 3, 1, mix(jade, DEEP, 0.45))
      if (on) px(ctx, ox + sway, oy + 1, 1, 1, mix(JADE, INK, 0.7))
    } else {
      px(ctx, ox - 1 + sway, oy, 3, 1, goldHi)
      px(ctx, ox - 1 + sway, oy + 1, 3, 1, goldMid)
      px(ctx, ox + 1 + sway, oy + 1, 1, 1, on ? GS : dim(GS, 0.3))
      px(ctx, ox + sway, oy + 2, 1, 1, on ? GS : dim(GS, 0.3))
      if (on) px(ctx, ox - 1 + sway, oy + 1, 1, 1, GH)
    }
  }

  // Motes circling the window, one more per late tier.
  const motes = pCore > 0.7 ? (tier >= 6 ? 3 : glazed ? 2 : trim ? 1 : 0) : 0
  for (let i = 0; i < motes; i++) {
    const a = t * 1.1 + (i * Math.PI * 2) / motes
    px(ctx, Math.round(Math.cos(a) * 4), -8 + Math.round(Math.sin(a) * 2), 1, 1, on ? (i % 2 === 0 ? LIT : C) : dim(MID, 0.35))
  }

  // Firing flash: the window flares and light spills past the stone edges.
  if (on && f > 0.02) {
    glowIn(ctx, 0, -8, 3 + Math.round(f * 5), HI, 0.3 + f * 0.5)
    if (f > 0.3) {
      px(ctx, -1, -10, 3, 1, HI); px(ctx, -1, -6, 3, 1, HI)
      px(ctx, -2, -9, 1, 3, LIT); px(ctx, 2, -9, 1, 3, LIT)
      px(ctx, side * 6, -8, 1, 1, LIT)
      if (f > 0.55) px(ctx, side * 7, -9, 1, 1, mix(LIT, INK, 0.35))
    }
  }

  // Tier six: a halo breathing around the spark.
  if (tier >= 6 && on && pCore > 0.7) {
    const br = 0.5 + 0.5 * Math.sin(t * 1.7)
    px(ctx, -2, fy, 1, 1, mix(C, INK, 0.2 + br * 0.3)); px(ctx, 2, fy, 1, 1, mix(C, INK, 0.2 + br * 0.3))
    glowIn(ctx, 0, fy, 2, C, 0.1 + br * 0.12)
  }

  ctx.restore()
}

const turret: Turret = {
  name: 'Moonpool Lantern',
  origin: 'West Lake moon-window stone lanterns, with a pulse core where the candle stood.',
  muzzle: [0, -8],
  draw,
}

export default turret
