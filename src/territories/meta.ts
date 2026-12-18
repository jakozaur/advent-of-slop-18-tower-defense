import { INK, glow, px, rnd, type Ctx, type Territory } from '../territory'

// Muse, executor of the twilight moor: a standing-stone keep under a hovering
// infinity loop, saving its royal-blue fire for prey already wounded.
const C = '#5b8cff'
const DEEP = '#2f4fd6'
const PALE = '#d7e5ff'
const CORE = '#ffffff'

const HI = '#a8a1d1'
const LT = '#7f78ad'
const BASE = '#5d5784'
const SH = '#413d63'
const DEEP_STONE = '#2c2947'
const DARK = '#232038'

const DIM_HI = '#5a6aa8'
const DIM_MID = '#3b4678'
const DIM_LO = '#2a3158'

const STEM_LT = '#b3abd6'
const STEM_SH = '#8a84b8'
const PINE_LT = '#2e5a68'
const PINE_SH = '#1f3d4e'
const WOOD = '#3d3549'
const WOOD_LT = '#5a5175'

type LoopCols = { hi: string; mid: string; lo: string }
const LOOP_LIT: LoopCols = { hi: PALE, mid: C, lo: DEEP }
const LOOP_DIM: LoopCols = { hi: DIM_HI, mid: DIM_MID, lo: DIM_LO }

/** One diamond ring of the loop, 1px INK outline, lit from the upper left. */
function loopRing(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, cols: LoopCols, wave = -1) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x - cx) / rx
      const dy = (y - cy) / ry
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d < 0.55 || d > 1.08) continue
      let color = dy < -0.28 ? cols.hi : dy > 0.38 ? cols.lo : cols.mid
      if (d > 0.96 || d < 0.65) color = INK
      if (wave >= 0) {
        const phase = (Math.atan2(dy * ry, dx * rx) / (Math.PI * 2) + 1) % 1
        if ((phase - wave + 1) % 1 < 0.09) color = CORE
      }
      px(ctx, x, y, 1, 1, color)
    }
  }
}

/** Filled ellipse blob, lit left half, shaded right half, INK edge pixels. */
function blob(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, left: string, right: string) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    const t = (y - cy) / ry
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - t * t)))
    if (half < 1) continue
    px(ctx, cx - half, y, half, 1, left)
    px(ctx, cx, y, half, 1, right)
    px(ctx, cx - half, y, 1, 1, INK)
    px(ctx, cx + half - 1, y, 1, 1, INK)
  }
}

/** Glowing royal mushroom: pale stem, domed cap lit on the left, INK rim. */
function shroom(ctx: Ctx, cx: number, gy: number, stemH: number, capW: number, channel: number) {
  const top = gy - stemH
  px(ctx, cx - Math.floor(capW / 2), top, capW, 1, DEEP)
  px(ctx, cx - 1, gy - stemH, 3, stemH, STEM_LT)
  px(ctx, cx, gy - stemH, 1, stemH, STEM_SH)
  const rows: [number, number][] = [[capW, top - 1], [capW - 2, top - 2], [capW - 4, top - 3]]
  for (const [w, y] of rows) {
    const x0 = cx - Math.floor(w / 2)
    const mid = Math.floor(w / 2)
    px(ctx, x0, y, mid, 1, C)
    px(ctx, x0 + mid, y, w - mid, 1, DEEP)
    px(ctx, x0, y, 1, 1, INK)
    px(ctx, x0 + w - 1, y, 1, 1, INK)
  }
  const w3 = capW - 4
  if (w3 >= 3) px(ctx, cx - Math.floor(w3 / 2) + 1, top - 3, 2, 1, PALE)
  else px(ctx, cx, top - 3, 1, 1, PALE)
  if (channel % 2 === 0) {
    const w2 = capW - 2
    px(ctx, cx - Math.floor(w2 / 2) + 1, top - 2, w2 >= 5 ? 2 : 1, 1, PALE)
  } else {
    px(ctx, cx - Math.floor(capW / 2) + 1, top - 1, 2, 1, PALE)
  }
}

type Box = readonly [number, number, number, number]

/** Glow capped so its diamond stays inside the allowed drawing box. */
function glowIn(ctx: Ctx, x: number, y: number, r: number, color: string, strength: number, box: Box) {
  const rr = Math.min(r, x - box[0], box[1] - x, y - box[2], box[3] - y)
  if (rr < 1) return
  glow(ctx, x, y, rr, color, strength)
}

const TOWER_BOX: Box = [-18, 18, -52, 6]
const SAT_BOX: Box = [-7, 7, -16, 3]
const PROP0_BOX: Box = [-8, 8, -26, 2]
const PROP1_BOX: Box = [-6, 6, -10, 2]
const PROP2_BOX: Box = [-4, 4, -4, 1]

const territory: Territory = {
  name: 'Muse',
  color: C,
  ability: 'Mercy Loop',
  description: 'Hunts viruses at 32% health or less and deals double damage to them.',
  damage: 18,
  interval: 1.8,
  effect: 'execute',
  biome: {
    ground: ['#2c2a52', '#45407c', '#7169ba'],
    cliff: ['#211e33', '#3c3852', '#6d6789'],
    speck: '#9db8ff',
  },

  drawTower(ctx, s) {
    const lit = s.compute > 0
    const blaze = s.compute / 6
    const aimLen = Math.hypot(s.aimX, s.aimY)
    const ax = aimLen > 0 ? s.aimX / aimLen : 0
    const ay = aimLen > 0 ? s.aimY / aimLen : 0
    const leanX = Math.abs(ax) > 0.7 ? Math.sign(ax) : 0
    const loopX = leanX + Math.round(-ax * s.fire * 1.5)
    const loopY = lit ? Math.round(Math.sin(s.time * 1.4)) : 0
    const loopCY = Math.max(-48, -47 + loopY - Math.round(ay * s.fire * 1.5))

    // Pennant on a pole at the right cornice corner, drooping when dormant.
    px(ctx, 12, -38, 1, 16, WOOD)
    for (let i = 0; i < 5; i++) {
      const waveOff = lit ? Math.round(Math.sin(s.time * 3.2 - i * 0.9)) : Math.floor(i / 2)
      const h = i === 4 ? 2 : 3
      px(ctx, 13 + i, -37 + waveOff, 1, h, i < 2 ? C : DEEP)
    }
    if (lit) px(ctx, 13, -37 + Math.round(Math.sin(s.time * 3.2)), 3, 1, PALE)

    // Plinth the keep stands on.
    px(ctx, -15, 1, 30, 2, LT)
    px(ctx, -15, 3, 30, 3, BASE)
    px(ctx, 5, 3, 10, 3, SH)
    px(ctx, -15, 1, 1, 5, INK)
    px(ctx, 14, 1, 1, 5, INK)
    px(ctx, -15, 5, 30, 1, INK)
    px(ctx, -15, 1, 30, 1, HI)

    // Tapered shaft, lit face left, shaded face right.
    for (let y = -18; y <= 0; y++) {
      const hw = 11 - Math.floor(-y / 6)
      px(ctx, -hw, y, hw, 1, LT)
      px(ctx, 0, y, hw, 1, SH)
      px(ctx, -hw, y, 1, 1, INK)
      px(ctx, hw - 1, y, 1, 1, INK)
    }
    px(ctx, -8, -18, 16, 1, HI)
    // Lichen speckle on the lit face and a crack on the shaded face.
    for (let i = 0; i < 7; i++) {
      const lx = -8 + Math.floor(rnd(i + 1, 7) * 6)
      const ly = -16 + Math.floor(rnd(i + 1, 8) * 15)
      px(ctx, lx, ly, 1, 1, i % 2 ? '#9db8ff' : HI)
    }
    px(ctx, 6, -4, 1, 1, DEEP_STONE)
    px(ctx, 5, -6, 1, 1, DEEP_STONE)
    px(ctx, 6, -8, 1, 1, DEEP_STONE)
    px(ctx, 5, -10, 1, 1, DEEP_STONE)

    // Cornice ledge.
    px(ctx, -13, -21, 26, 1, HI)
    px(ctx, -13, -20, 26, 2, BASE)
    px(ctx, 3, -20, 10, 2, SH)
    px(ctx, -13, -19, 26, 1, INK)
    px(ctx, -13, -21, 1, 3, INK)
    px(ctx, 12, -21, 1, 3, INK)

    // Upper turret and its cap.
    for (let y = -32; y <= -22; y++) {
      const hw = y < -28 ? 6 : 7
      px(ctx, -hw, y, hw, 1, LT)
      px(ctx, 0, y, hw, 1, SH)
      px(ctx, -hw, y, 1, 1, INK)
      px(ctx, hw - 1, y, 1, 1, INK)
    }
    px(ctx, -8, -35, 17, 1, HI)
    px(ctx, -8, -34, 17, 2, BASE)
    px(ctx, 2, -34, 7, 2, SH)
    px(ctx, -8, -33, 17, 1, INK)

    // Broken shoulder stones, the left one taller.
    px(ctx, -8, -39, 5, 4, LT)
    px(ctx, -8, -39, 5, 1, HI)
    px(ctx, -8, -39, 1, 4, INK)
    px(ctx, -4, -39, 1, 4, INK)
    px(ctx, 4, -38, 5, 3, SH)
    px(ctx, 4, -38, 5, 1, BASE)
    px(ctx, 4, -38, 1, 3, INK)
    px(ctx, 8, -38, 1, 3, INK)

    // Loop prongs rising from the cap between the shoulder stones.
    px(ctx, -3, -44, 2, 10, SH)
    px(ctx, 2, -44, 2, 10, SH)
    px(ctx, -3, -44, 1, 10, INK)
    px(ctx, 3, -44, 1, 10, INK)

    // Door with a glowing slit once compute flows.
    px(ctx, -1, -9, 2, 1, INK)
    px(ctx, -3, -8, 6, 1, INK)
    px(ctx, -3, -7, 1, 8, INK)
    px(ctx, 2, -7, 1, 8, INK)
    px(ctx, -2, -7, 4, 8, DEEP_STONE)
    if (lit) {
      px(ctx, 0, -6, 1, 5, s.compute >= 4 ? PALE : C)
      if (s.compute >= 5) px(ctx, -1, -5, 3, 3, C)
    }
    px(ctx, -4, 1, 8, 1, HI)

    // Windows wake up in stages: turret slit first, side windows ablaze at 5.
    px(ctx, -2, -30, 4, 6, INK)
    px(ctx, -1, -29, 2, 4, lit ? (s.compute >= 3 ? PALE : C) : DARK)
    if (lit) px(ctx, -1, -27, 2, 1, INK)
    px(ctx, -8, -13, 3, 5, INK)
    px(ctx, -7, -12, 1, 3, s.compute >= 3 ? C : DARK)
    px(ctx, 5, -16, 3, 5, INK)
    px(ctx, 6, -15, 1, 3, s.compute >= 5 ? PALE : DARK)
    if (lit) glowIn(ctx, 0, -4, 3 + blaze * 3, C, 0.2 + blaze * 0.3, TOWER_BOX)

    // Braziers on the cornice corners, tight against the turret.
    for (const bx of [-10, 9]) {
      px(ctx, bx, -27, 2, 6, DEEP_STONE)
      px(ctx, bx - 2, -29, 6, 2, INK)
      px(ctx, bx - 1, -27, 4, 1, SH)
      if (!lit) {
        px(ctx, bx - 1, -29, 4, 1, '#3a3340')
        continue
      }
      const flick = Math.sin(s.time * 9 + bx * 1.7) > 0.35 ? 1 : 0
      const fh = (s.compute >= 5 ? 4 : 3) - flick
      px(ctx, bx - 2, -29, 1, 2, DEEP)
      px(ctx, bx + 3, -29, 1, 2, DEEP)
      px(ctx, bx - 1, -30, 4, 1, DEEP)
      px(ctx, bx, -30 - fh + 1, 2, fh, C)
      px(ctx, bx, -30 - fh, 2, 1, PALE)
      if (flick) px(ctx, bx - 1, -31, 1, 2, C)
      glowIn(ctx, bx + 1, -30, 3 + blaze * 4, C, 0.3 + blaze * 0.35, TOWER_BOX)
    }

    // The hovering infinity loop, with a spark forever travelling it.
    if (lit) glowIn(ctx, loopX, loopCY, Math.round(8 + blaze * 6), C, 0.16 + blaze * 0.3 + 0.05 * Math.sin(s.time * 2), TOWER_BOX)
    const cols = lit ? LOOP_LIT : LOOP_DIM
    const wave = lit ? (s.time * 0.16) % 1 : -1
    loopRing(ctx, -5 + loopX, loopCY, 6, 4.5, cols, wave)
    loopRing(ctx, 5 + loopX, loopCY, 6, 4.5, cols, wave)
    px(ctx, loopX - 1, loopCY, 3, 1, lit ? CORE : DIM_MID)
    px(ctx, loopX, loopCY - 1, 1, 3, lit ? PALE : DIM_HI)
    if (s.fire > 0.05 && lit) {
      const mx = loopX + Math.round(ax * 7)
      const my = Math.max(-51, loopCY + Math.round(ay * 5))
      glowIn(ctx, mx, my, Math.round(4 + s.fire * 6), C, 0.3 + s.fire * 0.7, TOWER_BOX)
      px(ctx, mx - 1, my, 3, 1, CORE)
      px(ctx, mx, my - 1, 1, 3, CORE)
    }

    // Embers drifting up off the cornice at high compute.
    if (s.compute >= 3) {
      for (let i = 0; i < 5; i++) {
        const cyc = (s.time * 0.12 + i * 0.23) % 1
        const ex = -10 + i * 5 + Math.round(Math.sin(s.time * 2 + i * 1.7) * 1.5)
        const ey = Math.round(-24 - cyc * 15)
        px(ctx, ex, ey, 1, 1, i % 2 ? C : PALE)
      }
    }
  },

  drawSatellite(ctx, s) {
    const lean = (s.index % 3) - 1
    const bob = Math.round(Math.sin(s.time * 2 + s.seed * 9))
    // Stone stump base.
    px(ctx, -5, -3, 11, 1, HI)
    px(ctx, -5, -2, 11, 2, BASE)
    px(ctx, 1, -2, 5, 2, SH)
    px(ctx, -5, -2, 1, 2, INK)
    px(ctx, 5, -2, 1, 2, INK)
    px(ctx, -4, -1, 9, 3, LT)
    px(ctx, 1, -1, 4, 3, SH)
    px(ctx, -4, -1, 1, 3, INK)
    px(ctx, 4, -1, 1, 3, INK)
    px(ctx, -4, 1, 9, 1, INK)
    // Stem under the cap.
    px(ctx, -2 + lean, -7, 4, 4, STEM_LT)
    px(ctx, lean, -7, 2, 4, STEM_SH)
    // Gill row, then the royal dome in stacked rows.
    px(ctx, -6 + lean, -8, 13, 1, DEEP)
    const rows: [number, number][] = [[13, -9], [11, -10], [9, -11], [6, -12]]
    for (const [w, y] of rows) {
      const x0 = lean - Math.floor(w / 2)
      const mid = Math.floor(w / 2)
      px(ctx, x0, y, mid, 1, C)
      px(ctx, x0 + mid, y, w - mid, 1, DEEP)
      px(ctx, x0, y, 1, 1, INK)
      px(ctx, x0 + w - 1, y, 1, 1, INK)
    }
    px(ctx, lean - 2, -12, 2, 1, PALE)
    for (let i = 0; i < 3; i++) {
      const sx = lean - 3 + Math.floor(rnd(s.seed, i + 1) * 5)
      const sy = -11 + Math.floor(rnd(s.seed, i + 4) * 2)
      px(ctx, sx, sy, 2, 1, PALE)
    }
    // A mote orb hovering over the cap, flaring with every shot.
    const orbX = lean + (rnd(s.seed, 9) > 0.5 ? 2 : -2)
    const orbY = -14 + Math.min(0, bob)
    glowIn(ctx, orbX, orbY, Math.round(3 + s.fire * 4), C, 0.45 + s.fire * 0.4, SAT_BOX)
    px(ctx, orbX - 1, orbY, 3, 2, PALE)
    px(ctx, orbX, orbY - 1, 1, 1, CORE)
    if (s.fire > 0.1) px(ctx, orbX + Math.round(s.fire * 2), orbY, 1, 1, CORE)
    if (s.selected && Math.floor(s.time * 2 + s.index) % 2 === 0) {
      px(ctx, orbX - 3, orbY, 1, 1, PALE)
      px(ctx, orbX + 3, orbY, 1, 1, PALE)
    }
  },

  drawProp(ctx, s) {
    if (s.size === 0) {
      const variant = Math.min(2, Math.floor(rnd(s.seed, 0) * 3))
      if (variant === 0) {
        // Carved standing stone with a pulsing loop glyph.
        px(ctx, -5, 0, 11, 2, BASE)
        px(ctx, 1, 0, 5, 2, SH)
        px(ctx, -5, 1, 11, 1, INK)
        for (let y = -20; y <= -1; y++) {
          const hw = y < -17 ? 3 : 4
          px(ctx, -hw, y, hw, 1, LT)
          px(ctx, 0, y, hw, 1, SH)
          px(ctx, -hw, y, 1, 1, INK)
          px(ctx, hw - 1, y, 1, 1, INK)
        }
        px(ctx, -2, -20, 4, 1, HI)
        px(ctx, 2, -19, 1, 1, DEEP_STONE)
        px(ctx, 1, -6, 1, 2, DEEP_STONE)
        px(ctx, -1, -4, 1, 1, DEEP_STONE)
        const pulse = (s.time * 0.3 + s.seed * 3) % 1
        const glyph: LoopCols = pulse < 0.25 ? { hi: CORE, mid: PALE, lo: C } : { hi: PALE, mid: C, lo: DEEP }
        if (pulse < 0.25) glowIn(ctx, 0, -12, 3, C, 0.4, PROP0_BOX)
        loopRing(ctx, 0, -12, 2.6, 2, glyph)
        return
      }
      if (variant === 1) {
        // Crooked twilight pine with glow dots under the canopy.
        const leanDir = rnd(s.seed, 1) > 0.5 ? 1 : -1
        px(ctx, -3, 1, 7, 1, DEEP_STONE)
        for (let i = 0; i < 13; i++) {
          const tx = Math.round(leanDir * i * 0.35)
          px(ctx, tx - 1, -i, 2, 1, WOOD)
          px(ctx, tx - 1, -i, 1, 1, WOOD_LT)
        }
        blob(ctx, leanDir * 2, -18, 6, 4, PINE_LT, PINE_SH)
        blob(ctx, -leanDir * 2, -14, 5, 3, PINE_LT, PINE_SH)
        blob(ctx, 0, -21, 4, 3, PINE_LT, PINE_SH)
        for (let i = 0; i < 3; i++) {
          const gx = -4 + Math.floor(rnd(s.seed, i + 2) * 9)
          const gy = -16 + Math.floor(rnd(s.seed, i + 6) * 5)
          px(ctx, gx, gy, 1, 1, '#7fb2c9')
        }
        // Two bare lower limbs reaching out from under the canopy, tufted tips.
        const limbA = Math.round(leanDir * 10 * 0.35)
        const dirA = -leanDir
        px(ctx, limbA + dirA, -10, 1, 1, WOOD)
        px(ctx, limbA + dirA * 2, -10, 1, 1, WOOD)
        px(ctx, limbA + dirA * 3, -11, 1, 1, WOOD)
        px(ctx, limbA + dirA * 4, -11, 1, 1, WOOD)
        blob(ctx, limbA + dirA * 4, -12, 2, 1, PINE_LT, PINE_SH)
        const limbB = Math.round(leanDir * 13 * 0.35)
        const dirB = leanDir
        px(ctx, limbB + dirB, -13, 1, 1, WOOD)
        px(ctx, limbB + dirB * 2, -13, 1, 1, WOOD)
        px(ctx, limbB + dirB * 3, -14, 1, 1, WOOD)
        blob(ctx, limbB + dirB * 2, -15, 1, 1, PINE_LT, PINE_SH)
        if (Math.sin(s.time * 2 + s.seed * 20) > 0.2) px(ctx, -leanDir * 2 + 2, -11, 1, 1, PALE)
        if (Math.sin(s.time * 2 + s.seed * 20 + 2.4) > 0.2) px(ctx, leanDir * 2 - 3, -14, 1, 1, PALE)
        return
      }
      // Lantern post, its lamp swaying gently.
      const side = rnd(s.seed, 2) > 0.5 ? 1 : -1
      const swing = Math.round(Math.sin(s.time * 1.4 + s.seed * 12))
      px(ctx, -3, 0, 7, 2, BASE)
      px(ctx, 2, 0, 3, 2, SH)
      px(ctx, -3, 1, 7, 1, INK)
      px(ctx, 0, -19, 2, 20, WOOD)
      px(ctx, 0, -19, 1, 20, WOOD_LT)
      const armX = side > 0 ? 0 : -6
      px(ctx, armX, -20, 7, 2, WOOD)
      px(ctx, armX, -20, 7, 1, INK)
      px(ctx, side > 0 ? 1 : -2, -18, 2, 1, WOOD)
      const lx = side * 5 + swing
      px(ctx, side * 5, -18, 1, 1, INK)
      px(ctx, lx, -17, 1, 1, INK)
      const bright = Math.sin(s.time * 2.4 + s.seed * 9) > -0.2
      glowIn(ctx, lx, -13, 5, C, bright ? 0.5 : 0.3, PROP0_BOX)
      px(ctx, lx - 2, -16, 4, 6, INK)
      px(ctx, lx - 1, -15, 2, 4, bright ? PALE : C)
      px(ctx, lx - 2, -17, 4, 1, INK)
      px(ctx, lx - 1, -11, 2, 1, INK)
      return
    }

    if (s.size === 1) {
      const variant = Math.min(2, Math.floor(rnd(s.seed, 1) * 3))
      if (variant === 0) {
        // Glowing mushroom pair, one tall and one small.
        px(ctx, -5, 1, 5, 1, DEEP_STONE)
        px(ctx, 3, 1, 4, 1, DEEP_STONE)
        shroom(ctx, -2, 1, 7, 9, 0)
        shroom(ctx, 3, 1, 3, 6, 1)
        glowIn(ctx, -2, -7, 4, C, 0.28 + 0.12 * Math.sin(s.time * 2 + s.seed * 8), PROP1_BOX)
        return
      }
      if (variant === 1) {
        // Lichen boulder with a baby mushroom on top.
        blob(ctx, 0, -3, 6, 3, LT, SH)
        px(ctx, -3, 0, 7, 1, BASE)
        px(ctx, -2, -5, 4, 1, HI)
        for (let i = 0; i < 3; i++) {
          px(ctx, -4 + Math.floor(rnd(s.seed, i + 3) * 5), -5 + Math.floor(rnd(s.seed, i + 6) * 3), 1, 1, '#9db8ff')
        }
        if (rnd(s.seed, 5) > 0.4) shroom(ctx, 3, -5, 1, 5, 4)
        return
      }
      // Heather shrub in indigo shades with pale flowers.
      blob(ctx, -2, -2, 4, 3, '#44549e', '#2f3a75')
      blob(ctx, 2, -3, 4, 3, '#44549e', '#2f3a75')
      blob(ctx, 0, -5, 3, 2, '#5563b3', '#3d4a94')
      px(ctx, -5, 0, 11, 1, '#2f3a75')
      const flowers: [number, number][] = [[-3, -3], [-1, -5], [1, -4], [3, -3], [0, -2]]
      flowers.forEach(([fx, fy], i) => {
        if (rnd(s.seed, i + 2) < 0.25) return
        px(ctx, fx, fy, 1, 1, Math.floor(s.time * 2 + i) % 2 ? PALE : C)
      })
      return
    }

    // Small ground detail.
    const variant = Math.min(2, Math.floor(rnd(s.seed, 2) * 3))
    if (variant === 0) {
      // Swaying grass tuft.
      for (let i = 0; i < 6; i++) {
        const bx = -3 + Math.floor(rnd(s.seed, i + 1) * 7)
        const bh = 2 + Math.floor(rnd(s.seed, i + 5) * 2)
        px(ctx, bx, 1 - bh, 1, bh, i % 2 ? '#6f68b8' : '#4f7a8a')
        const sway = Math.round(Math.sin(s.time * 2.2 + s.seed * 15 + bx))
        px(ctx, bx + sway, -bh, 1, 1, i % 2 ? '#9db8ff' : '#6f9ab5')
      }
      return
    }
    if (variant === 1) {
      // Pebble cluster.
      px(ctx, -3, -1, 4, 2, BASE)
      px(ctx, -3, -1, 1, 2, INK)
      px(ctx, 0, -1, 2, 2, SH)
      px(ctx, 1, 0, 3, 1, LT)
      px(ctx, 3, -2, 2, 2, SH)
      px(ctx, 3, -2, 1, 1, INK)
      px(ctx, -2, -1, 2, 1, HI)
      return
    }
    if (rnd(s.seed, 7) > 0.5) {
      // One small glow mushroom.
      shroom(ctx, 0, 1, 2, 5, 3)
      glowIn(ctx, 0, -3, 2, C, 0.3 + 0.1 * Math.sin(s.time * 2 + s.seed * 8), PROP2_BOX)
    } else {
      // Lone moor flower.
      px(ctx, 0, -2, 1, 3, '#4f7a8a')
      px(ctx, -1, -4, 3, 1, C)
      px(ctx, 0, -3, 1, 1, PALE)
    }
  },

  drawShot(ctx, s) {
    const dx = s.x1 - s.x0
    const dy = s.y1 - s.y0
    const len = Math.hypot(dx, dy) || 1
    const ux = dx / len
    const uy = dy / len
    const hx = s.x0 + dx * s.t
    const hy = s.y0 + dy * s.t
    for (let i = 1; i <= 6; i++) {
      if (s.t * len - i * 2 < 0) break
      px(ctx, hx - ux * i * 2, hy - uy * i * 2, 1, 1, i < 3 ? C : DEEP)
    }
    glow(ctx, hx, hy, Math.round(4 + (1 - s.t) * 2), C, 0.55)
    px(ctx, hx, hy - 2, 1, 1, C)
    px(ctx, hx - 1, hy - 1, 3, 1, C)
    px(ctx, hx - 2, hy, 5, 1, C)
    px(ctx, hx - 1, hy + 1, 3, 1, DEEP)
    px(ctx, hx, hy + 2, 1, 1, DEEP)
    px(ctx, hx - 1, hy, 3, 1, PALE)
    px(ctx, hx, hy, 1, 1, CORE)
    if (s.t > 0.78) {
      const k = 1 + Math.round(((s.t - 0.78) / 0.22) * 3)
      px(ctx, s.x1 - k, s.y1, 1, 1, PALE)
      px(ctx, s.x1 + k, s.y1, 1, 1, PALE)
      px(ctx, s.x1, s.y1 - k, 1, 1, PALE)
      px(ctx, s.x1, s.y1 + k, 1, 1, PALE)
      if (k > 2) {
        px(ctx, s.x1 - k, s.y1 - k, 1, 1, C)
        px(ctx, s.x1 + k, s.y1 - k, 1, 1, C)
        px(ctx, s.x1 - k, s.y1 + k, 1, 1, C)
        px(ctx, s.x1 + k, s.y1 + k, 1, 1, C)
      }
    }
  },
}

export default territory
