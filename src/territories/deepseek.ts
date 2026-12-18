// DeepSeek: the Mist Pulse pagoda. A three-tiered lacquer pagoda on a mossy
// stone plinth, hung with warm paper lanterns, standing in a lush bamboo
// wetland of mint and deep turquoise. A gold sorin finial crowns the top
// roof and a plasma jewel floats in it, spitting a seeking pulse at whatever
// enemy is still healthiest.
//
// Compute 0 sleeps: lanterns out, windows cold, jewel a dim ember. Each level
// wakes another lantern, then gold trim, drifting motes, a second ring and
// finally a blazing halo.
import {
  INK,
  glow,
  mix,
  px,
  rnd,
  type Ctx,
  type PropState,
  type SatelliteState,
  type ShotState,
  type Territory,
  type TowerState,
} from '../territory'

// Signature mint, kept green of the board's pure cyan crystals.
const C = '#3df2c4'
const MINT_LIGHT = '#a6ffe6'
const MINT_HOT = '#eefffb'
const MINT_MID = '#2ad0ab'
const MINT_DEEP = '#0f7f6c'
const MINT_DIM = '#2d6a62'

// Wet lacquer timber, pale mint plaster, glazed turquoise tiles, warm gold.
const LACQ_HI = '#2f8f7c'
const LACQ = '#1a6055'
const LACQ_SH = '#114540'
const PLASTER_HI = '#d2f4e2'
const PLASTER = '#a2dec6'
const PLASTER_SH = '#68b39c'
const TILE_HI = '#63ebc5'
const TILE = '#27bd9c'
const TILE_SH = '#148575'
const TILE_DEEP = '#0b4f4c'
const GOLD_HI = '#fff0b0'
const GOLD = '#f0c463'
const GOLD_SH = '#a97c33'

// Wet stone, moss, paper lanterns, bamboo.
const STONE_HI = '#a7c0b2'
const STONE = '#6f948a'
const STONE_SH = '#436b62'
const MOSS_HI = '#7fd88a'
const MOSS = '#4aa86a'
const MOSS_SH = '#2c7150'
const PAPER_HOT = '#fff6d8'
const PAPER = '#ffd98e'
const PAPER_SH = '#c98a45'
const WARM = '#ffb861'
const DARK = '#12292c'
const BAMBOO_HI = '#c2f79c'
const BAMBOO = '#7fd873'
const BAMBOO_SH = '#3f9b5e'
const LEAF_HI = '#a9f2b0'
const LEAF = '#5fcf8a'
const LEAF_SH = '#2f8f66'

type Box = readonly [number, number, number, number]

const TOWER_BOX: Box = [-18, 18, -52, 6]
const SAT_BOX: Box = [-7, 7, -16, 3]
const PROP_BOXES: Record<PropState['size'], Box> = {
  0: [-8, 8, -26, 2],
  1: [-6, 6, -10, 2],
  2: [-4, 4, -4, 1],
}

/** Height of the plasma jewel above the tower anchor, and of the board's muzzle. */
const PEARL_Y = -43
const MUZZLE_Y = -34
/** How far a shot must be lifted so it leaves the jewel, not the board's muzzle. */
const SHOT_LIFT = PEARL_Y - MUZZLE_Y

/** Glow, clamped so its diamond never leaves the allowed drawing box. */
function glowIn(ctx: Ctx, x: number, y: number, r: number, color: string, strength: number, box: Box): void {
  const rr = Math.floor(Math.min(r, x - box[0], box[1] - x, y - box[2], box[3] - y))
  if (rr >= 1) glow(ctx, x, y, rr, color, strength)
}

/** Darkened version of a colour for the dormant tower. */
const dim = (color: string, k = 0.45): string => mix(color, INK, k)

// ---------------------------------------------------------------------------------------------------------------
// Bamboo

/**
 * One curving bamboo culm. `amp` scales how far it leans and sways, so props
 * can keep their tips inside a narrow box. Returns the tip for the fronds.
 */
function culm(
  ctx: Ctx,
  x0: number,
  gy: number,
  height: number,
  lean: number,
  phase: number,
  time: number,
  lit = true,
  amp = 2.2,
): { x: number; y: number } {
  const sway = lit ? Math.sin(time * 1.25 + phase) * amp * 0.45 : 0
  let tipX = x0
  for (let i = 0; i < height; i++) {
    const f = i / Math.max(1, height - 1)
    const x = Math.round(x0 + lean * f * f * amp + sway * f * f)
    const y = gy - i
    const node = i > 0 && i % 4 === 0
    if (node) {
      px(ctx, x - 1, y, 4, 1, lit ? BAMBOO_SH : dim(BAMBOO_SH))
      px(ctx, x - 1, y, 2, 1, lit ? BAMBOO_HI : dim(BAMBOO_HI, 0.3))
    } else {
      px(ctx, x, y, 2, 1, lit ? BAMBOO : dim(BAMBOO))
      px(ctx, x, y, 1, 1, lit ? BAMBOO_HI : dim(BAMBOO_HI, 0.3))
      px(ctx, x + 1, y, 1, 1, lit ? BAMBOO_SH : dim(BAMBOO_SH, 0.2))
    }
    tipX = x
  }
  return { x: tipX, y: gy - height }
}

/** A fan of thin leaves springing from a node. `reach` is how far the tips go. */
function frond(ctx: Ctx, x: number, y: number, dir: 1 | -1, phase: number, time: number, lit = true, reach = 3): void {
  const wob = lit ? Math.round(Math.sin(time * 1.7 + phase) * 0.8) : 0
  const hi = lit ? LEAF_HI : dim(LEAF_HI, 0.35)
  const mid = lit ? LEAF : dim(LEAF)
  const lo = lit ? LEAF_SH : dim(LEAF_SH, 0.25)
  px(ctx, x, y + wob, 2, 1, mid)
  px(ctx, x + dir * 2, y - 1 + wob, Math.max(1, reach - 1), 1, hi)
  px(ctx, x + dir * reach, y - 2 + wob, 1, 1, lo)
  px(ctx, x + dir, y + 1 + wob, 2, 1, mid)
  px(ctx, x + dir * (reach - 1), y + wob, 1, 1, hi)
  px(ctx, x - dir, y + 1 + wob, 1, 1, lo)
}

/** A spray of fronds at the top of a culm, the classic bamboo crown. */
function crown(ctx: Ctx, x: number, y: number, dir: 1 | -1, phase: number, time: number, lit = true, reach = 3): void {
  frond(ctx, x, y, dir, phase, time, lit, reach)
  frond(ctx, x, y + 2, (dir === 1 ? -1 : 1) as 1 | -1, phase + 1.3, time, lit, reach)
  frond(ctx, x + dir, y - 2, dir, phase + 2.6, time, lit, reach)
}

// ---------------------------------------------------------------------------------------------------------------
// Building parts

/**
 * A glazed pagoda roof: three sloping tile courses, a ridge of gold or dark
 * tile, and upturned corners that curl out and up. `yTop` is the ridge row and
 * the eave's lowest row is yTop + 2, so a wall whose top beam sits at
 * yTop + 3 meets it cleanly.
 */
function eave(ctx: Ctx, yTop: number, half: number, level: number): void {
  const topHalf = Math.round(half * 0.45)
  const lit = level > 0
  const hi = lit ? TILE_HI : dim(TILE_HI, 0.4)
  const mid = lit ? TILE : dim(TILE, 0.45)
  const sh = lit ? TILE_SH : dim(TILE_SH, 0.35)
  const deep = lit ? TILE_DEEP : dim(TILE_DEEP, 0.25)

  // Ridge outline above the tiles.
  px(ctx, -topHalf - 1, yTop - 1, topHalf * 2 + 3, 1, INK)
  // Three courses widening to the eave line.
  for (let i = 0; i < 3; i++) {
    const hw = Math.round(topHalf + (half - topHalf) * (i / 2))
    const y = yTop + i
    px(ctx, -hw, y, hw, 1, i === 0 ? hi : i === 1 ? mid : sh)
    px(ctx, 0, y, hw, 1, i === 0 ? mid : i === 1 ? sh : deep)
    px(ctx, -hw - 1, y, 1, 1, INK)
    px(ctx, hw, y, 1, 1, INK)
    if (i > 0) {
      for (let x = -hw + 2; x < hw - 1; x += 3) px(ctx, x, y, 1, 1, i === 2 ? deep : sh)
    }
  }
  // Ridge cap: a gold line once compute flows, otherwise dark tile.
  const ridge = level >= 3 ? GOLD : lit ? GOLD_SH : TILE_DEEP
  for (let x = -topHalf; x < topHalf; x++) {
    if ((x + yTop) % 3 !== 0) px(ctx, x, yTop, 1, 1, ridge)
  }
  // Upturned corners: three steps out and up, gold bead on each tip.
  for (const dir of [-1, 1] as const) {
    const bx = dir * half
    const by = yTop + 2
    px(ctx, bx + dir, by - 1, 1, 1, hi)
    px(ctx, bx + dir * 2, by - 2, 1, 1, hi)
    px(ctx, bx + dir * 3, by - 3, 1, 1, level >= 2 ? GOLD : sh)
    px(ctx, bx + dir, by, 1, 1, INK)
    px(ctx, bx + dir * 2, by - 1, 1, 1, INK)
    px(ctx, bx + dir * 3, by - 2, 1, 1, INK)
  }
}

/**
 * A storey: mint plaster walls, lacquer corner posts, beams top and bottom.
 * `top` and `bottom` are the beam rows, so the wall is top+1 .. bottom-1.
 */
function storey(
  ctx: Ctx,
  top: number,
  bottom: number,
  half: number,
  level: number,
  base: number,
  windows: readonly number[],
  door = false,
): void {
  const lit = level > 0
  const plasterHi = lit ? PLASTER_HI : dim(PLASTER_HI, 0.5)
  const plaster = lit ? PLASTER : dim(PLASTER, 0.5)
  const plasterSh = lit ? PLASTER_SH : dim(PLASTER_SH, 0.42)

  for (let y = top + 1; y < bottom; y++) {
    px(ctx, -half, y, half, 1, plaster)
    px(ctx, 0, y, half, 1, plasterSh)
    px(ctx, -half, y, 1, 1, INK)
    px(ctx, half - 1, y, 1, 1, INK)
    // A lit sliver down the left edge, away from the corner post.
    if (y < bottom - 1 && half > 4) px(ctx, -half + 2, y, 1, 1, plasterHi)
  }
  // Corner posts.
  for (let y = top; y <= bottom; y++) {
    px(ctx, -half, y, 1, 1, lit ? LACQ_HI : dim(LACQ_HI))
    px(ctx, -half + 1, y, 1, 1, lit ? LACQ : dim(LACQ))
    px(ctx, half - 1, y, 1, 1, INK)
    px(ctx, half - 2, y, 1, 1, lit ? LACQ_SH : dim(LACQ_SH))
  }
  // Top and bottom beams.
  px(ctx, -half, top, half * 2, 1, lit ? LACQ_HI : dim(LACQ_HI))
  px(ctx, 0, top, half, 1, lit ? LACQ : dim(LACQ))
  px(ctx, -half, bottom, half * 2, 1, lit ? LACQ : dim(LACQ))
  px(ctx, 0, bottom, half, 1, lit ? LACQ_SH : dim(LACQ_SH))

  // Windows: ink frame, warm paper when awake, cold dark when not.
  windows.forEach((wx, i) => {
    const wy = top + 2
    const awake = level > base + i
    px(ctx, wx - 2, wy, 5, 5, INK)
    px(ctx, wx - 1, wy + 1, 3, 3, awake ? (level >= 5 ? PAPER_HOT : PAPER) : DARK)
    if (awake) {
      px(ctx, wx - 1, wy + 1, 2, 1, PAPER_HOT)
      px(ctx, wx, wy + 2, 1, 1, PAPER_SH)
      glowIn(ctx, wx, wy + 2, 3, WARM, 0.26 + level * 0.03, TOWER_BOX)
    }
  })

  if (door) {
    const dy = bottom - 7
    px(ctx, -3, dy, 7, 8, INK)
    px(ctx, -2, dy + 1, 5, 6, DARK)
    px(ctx, -2, dy + 1, 2, 6, lit ? '#1d4a44' : '#16302f')
    if (lit) {
      px(ctx, 0, dy + 2, 1, 5, level >= 4 ? PAPER : MINT_DIM)
      px(ctx, -1, dy + 1, 3, 1, level >= 4 ? PAPER : MINT_DEEP)
    }
    // Lintel and a small gold boss.
    px(ctx, -3, dy - 1, 7, 1, lit ? LACQ_HI : dim(LACQ_HI))
    px(ctx, -1, dy - 2, 3, 1, lit ? GOLD : GOLD_SH)
  }
}

/** A narrow lit slit, for storeys too small to carry a full window. Five rows tall. */
function slit(ctx: Ctx, x: number, y: number, awake: boolean, level: number): void {
  px(ctx, x - 1, y, 3, 5, INK)
  px(ctx, x, y + 1, 1, 3, awake ? (level >= 5 ? PAPER_HOT : PAPER) : DARK)
  if (awake) glowIn(ctx, x, y + 2, 2, WARM, 0.24 + level * 0.03, TOWER_BOX)
}

/** A hanging paper lantern: cord, ink frame, warm body, glow when lit. */
function lantern(ctx: Ctx, x: number, y: number, lit: boolean, phase: number, time: number, box: Box): void {
  const sway = lit ? Math.round(Math.sin(time * 1.15 + phase) * 0.7) : 0
  const bx = x - 1 + sway
  px(ctx, x, y, 1, 2, lit ? GOLD_SH : dim(GOLD_SH))
  px(ctx, bx - 1, y + 2, 4, 1, INK)
  px(ctx, bx - 1, y + 3, 4, 3, INK)
  px(ctx, bx, y + 3, 2, 3, lit ? PAPER_HOT : DARK)
  px(ctx, bx + 1, y + 3, 1, 3, lit ? PAPER : DARK)
  px(ctx, bx - 1, y + 6, 4, 1, INK)
  if (lit) {
    px(ctx, bx, y + 4, 2, 1, PAPER_HOT)
    px(ctx, bx + 1, y + 7, 1, 1, PAPER_SH)
    glowIn(ctx, bx + 1, y + 4, 3, WARM, 0.3, box)
  }
}

/**
 * The sorin finial crowning the top roof: a slim gold mast threaded through
 * two rings, with the plasma jewel skewered on it and a flame at the tip.
 */
function finial(ctx: Ctx, level: number, time: number): void {
  const lit = level > 0
  const hi = lit ? GOLD_HI : dim(GOLD_HI, 0.45)
  const base = lit ? GOLD : dim(GOLD, 0.5)
  const sh = lit ? GOLD_SH : dim(GOLD_SH, 0.4)

  // Mast, three pixels wide: lit face, base, ink shadow side.
  px(ctx, -1, -50, 1, 14, hi)
  px(ctx, 0, -50, 1, 14, base)
  px(ctx, 1, -50, 1, 14, INK)

  // Lower ring, 9 wide, resting on the ridge.
  px(ctx, -5, -38, 11, 1, INK)
  px(ctx, -4, -38, 9, 1, base)
  px(ctx, -4, -38, 4, 1, hi)
  // Upper ring, 5 wide, above the jewel.
  px(ctx, -3, -47, 7, 1, INK)
  px(ctx, -2, -47, 5, 1, base)
  px(ctx, -2, -47, 2, 1, hi)

  // Flame at the tip: a 3 wide bead under a 1 px spark.
  px(ctx, -2, -51, 5, 1, INK)
  px(ctx, -1, -51, 2, 1, hi)
  px(ctx, 0, -51, 1, 1, base)
  px(ctx, 0, -52, 1, 1, lit ? MINT_HOT : hi)
  if (level >= 4 && Math.sin(time * 1.9) > 0.35) px(ctx, -1, -52, 1, 1, hi)

  // A bead hanging under the lower ring.
  px(ctx, 0, -37, 1, 1, lit ? GOLD_HI : base)
}

/** The plasma jewel: the muzzle, the eye and the light of the tower. */
function plasmaOrb(ctx: Ctx, s: TowerState, level: number, ax: number, ay: number): void {
  const lit = level > 0
  const bob = lit ? Math.round(Math.sin(s.time * 1.6) * 0.8) : 0
  const ox = Math.max(-3, Math.min(3, Math.round(ax * (1.4 + s.fire * 2))))
  const oy = PEARL_Y + bob + Math.max(-2, Math.min(2, Math.round(ay * (1 + s.fire * 1.5))))
  const hot = level >= 5 ? MINT_HOT : MINT_LIGHT
  const mid = lit ? MINT_MID : MINT_DIM

  if (lit) {
    glowIn(ctx, ox, oy, Math.round(3 + level * 0.8 + s.fire * 5), C, 0.22 + level * 0.028 + s.fire * 0.35, TOWER_BOX)
  }
  // Ink halo, then a diamond core lit from the upper left.
  px(ctx, ox - 2, oy - 1, 1, 3, INK)
  px(ctx, ox + 2, oy - 1, 1, 3, INK)
  px(ctx, ox - 1, oy - 2, 3, 1, INK)
  px(ctx, ox - 1, oy + 2, 3, 1, INK)
  px(ctx, ox - 2, oy, 5, 1, mid)
  px(ctx, ox - 1, oy - 1, 3, 3, mid)
  px(ctx, ox, oy - 2, 1, 5, mid)
  px(ctx, ox - 1, oy, 2, 1, hot)
  px(ctx, ox, oy - 1, 1, 2, hot)
  px(ctx, ox, oy, 1, 1, lit ? MINT_HOT : MINT_DIM)
  if (s.fire > 0.05 && lit) {
    const fx = ox + Math.round(ax * (3 + s.fire * 3))
    const fy = oy + Math.round(ay * (3 + s.fire * 3))
    px(ctx, fx, fy, 1, 1, MINT_HOT)
    px(ctx, ox + Math.round(ax * 2), oy + Math.round(ay * 2), 1, 1, MINT_LIGHT)
    glowIn(ctx, fx, fy, Math.round(2 + s.fire * 4), MINT_LIGHT, 0.45 + s.fire * 0.4, TOWER_BOX)
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Tower

function drawTower(ctx: Ctx, s: TowerState): void {
  const level = Math.max(0, Math.min(6, Math.round(s.compute)))
  const lit = level > 0
  const t = s.time
  const aimLen = Math.hypot(s.aimX, s.aimY)
  const ax = aimLen > 0 ? s.aimX / aimLen : 0
  const ay = aimLen > 0 ? s.aimY / aimLen : 0

  // Bamboo thicket behind the pagoda, leaning out of the mist.
  const bl = culm(ctx, -13, 2, 24, -1, 0.4, t, lit, 2)
  frond(ctx, bl.x, bl.y, 1, 0.7, t, lit)
  frond(ctx, bl.x + 1, bl.y + 3, 1, 2.1, t, lit)
  const br = culm(ctx, 12, 2, 19, 1, 2.4, t, lit, 2)
  frond(ctx, br.x, br.y, -1, 3.4, t, lit)
  frond(ctx, br.x - 1, br.y + 3, -1, 1.2, t, lit)
  const bm = culm(ctx, -11, 2, 13, -1, 4.1, t, lit, 1.6)
  frond(ctx, bm.x, bm.y, 1, 5.3, t, lit)

  // --- Plinth and steps -----------------------------------------------------------------------------------------
  px(ctx, -15, 1, 31, 1, lit ? STONE_HI : dim(STONE_HI, 0.4))
  px(ctx, -15, 2, 31, 3, lit ? STONE : dim(STONE))
  px(ctx, 4, 2, 11, 3, lit ? STONE_SH : dim(STONE_SH, 0.3))
  px(ctx, -15, 1, 1, 5, INK)
  px(ctx, 15, 1, 1, 5, INK)
  px(ctx, -15, 5, 31, 1, INK)
  // Moss creeping over the stone.
  for (let i = 0; i < 9; i++) {
    const mx = -14 + Math.floor(rnd(i + 3, 2) * 29)
    const my = 2 + Math.floor(rnd(i + 7, 5) * 3)
    px(ctx, mx, my, i % 3 === 0 ? 2 : 1, 1, i % 2 === 0 ? (lit ? MOSS : dim(MOSS)) : (lit ? MOSS_SH : dim(MOSS_SH)))
  }
  // Front steps, lit riser left, shadow right.
  px(ctx, -4, 5, 9, 1, INK)
  px(ctx, -3, 5, 7, 1, lit ? STONE_HI : dim(STONE_HI, 0.4))
  px(ctx, -3, 6, 7, 1, lit ? STONE_SH : dim(STONE_SH, 0.3))

  // --- Base dressing, beside the plinth -------------------------------------------------------------------------
  // A mossy boulder to the left and a lily pad to the right.
  px(ctx, -18, 1, 5, 3, INK)
  px(ctx, -18, 1, 4, 1, lit ? STONE_HI : dim(STONE_HI, 0.4))
  px(ctx, -18, 2, 3, 1, lit ? STONE : dim(STONE))
  px(ctx, -17, 3, 3, 1, lit ? STONE_SH : dim(STONE_SH, 0.3))
  px(ctx, -17, 1, 2, 1, lit ? MOSS : dim(MOSS))
  px(ctx, -16, 2, 1, 1, lit ? MOSS_HI : dim(MOSS_HI, 0.3))
  px(ctx, 14, 3, 4, 2, INK)
  px(ctx, 14, 3, 4, 1, lit ? LEAF : dim(LEAF))
  px(ctx, 15, 2, 2, 1, lit ? LEAF_HI : dim(LEAF_HI, 0.3))
  if (lit) {
    px(ctx, 16, 2, 1, 1, level >= 5 ? PAPER_HOT : PAPER)
    px(ctx, 17, 1, 1, 1, C)
  }

  ctx.save()
  ctx.translate(0, Math.round(s.fire))

  // --- Bottom storey --------------------------------------------------------------------------------------------
  storey(ctx, -12, 0, 10, level, 0, [], true)
  slit(ctx, -6, -10, level >= 1, level)
  slit(ctx, 6, -10, level >= 2, level)
  eave(ctx, -15, 14, level)
  lantern(ctx, -12, -13, level >= 1, 0, t, TOWER_BOX)
  lantern(ctx, 11, -13, level >= 2, 1.7, t, TOWER_BOX)

  // --- Middle storey --------------------------------------------------------------------------------------------
  storey(ctx, -23, -16, 7, level, 2, [-1])
  eave(ctx, -26, 10, level)
  lantern(ctx, -9, -24, level >= 2, 2.9, t, TOWER_BOX)
  lantern(ctx, 8, -24, level >= 3, 4.3, t, TOWER_BOX)
  // A small gold bell at each middle eave corner.
  for (const dir of [-1, 1] as const) {
    const sway = Math.round(Math.sin(t * 1.3 + dir) * 0.6)
    px(ctx, dir * 12, -24, 1, 1, lit ? GOLD : GOLD_SH)
    px(ctx, dir * 12 + sway, -23, 1, 2, lit ? GOLD_SH : dim(GOLD_SH))
  }

  // --- Top storey, roof and finial ------------------------------------------------------------------------------
  storey(ctx, -33, -27, 5, level, 3, [])
  slit(ctx, 0, -32, level >= 3, level)
  eave(ctx, -36, 7, level)
  finial(ctx, level, t)
  plasmaOrb(ctx, s, level, ax, ay)

  // --- Life around the jewel ------------------------------------------------------------------------------------
  if (level >= 4) {
    const n = level >= 6 ? 3 : 2
    for (let i = 0; i < n; i++) {
      const a = t * 1.5 + (i * Math.PI * 2) / n
      const mx = Math.round(Math.cos(a) * (6 + (i % 2)))
      const my = PEARL_Y + Math.round(Math.sin(a) * 3)
      px(ctx, mx, my, 1, 1, i % 2 === 0 ? MINT_LIGHT : C)
    }
  }
  if (level >= 5) {
    // A second, wider ring of light, its gap turning slowly.
    const phase = t * 0.8
    const gap = Math.floor(((phase * 2) % 10) + 10) % 10
    for (let i = 0; i < 10; i++) {
      if (i === gap) continue
      const a = (i / 10) * Math.PI * 2 + phase
      px(ctx, Math.round(Math.cos(a) * 10), PEARL_Y + Math.round(Math.sin(a) * 4), 1, 1, i % 2 ? C : MINT_LIGHT)
    }
  }
  if (level >= 6) {
    glowIn(ctx, 0, PEARL_Y, 12, C, 0.13 + 0.05 * Math.sin(t * 2.1), TOWER_BOX)
    for (let i = 0; i < 6; i++) {
      const cyc = (t * 0.18 + i * 0.37) % 1
      const sx = Math.round(Math.sin(t * 1.4 + i * 2.1) * 8)
      px(ctx, sx, Math.round(-30 - cyc * 14), 1, 1, i % 2 === 0 ? MINT_LIGHT : C)
    }
  }

  // Marsh mist drifting off the plinth, always on, brighter with compute.
  const mistA = mix(PLASTER_SH, MINT_DEEP, 0.55)
  const mistB = mix(PLASTER_HI, C, 0.35)
  for (let i = 0; i < 6; i++) {
    const drift = ((t * 0.35 + i * 0.31) % 1)
    const mx = Math.round(-15 + drift * 8)
    const my = 4 - Math.round(Math.sin(drift * Math.PI) * 3) - (i % 3)
    px(ctx, mx, my, 2, 1, i % 2 === 0 ? mistA : mistB)
  }
  for (let i = 0; i < 4; i++) {
    const drift = ((t * 0.3 + i * 0.41 + 0.5) % 1)
    const mx = Math.round(14 - drift * 6)
    const my = 5 - Math.round(Math.sin(drift * Math.PI) * 2) - (i % 2)
    px(ctx, mx, my, 2, 1, i % 2 === 0 ? mistA : mistB)
  }

  ctx.restore()

  // Selection: a slow mint shimmer rising from the plinth.
  if (s.selected) glowIn(ctx, 0, 0, 5, C, 0.18 + 0.07 * Math.sin(t * 3), TOWER_BOX)
}

// ---------------------------------------------------------------------------------------------------------------
// Satellite: a stone lantern with a plasma bead and a bamboo sprig

function drawSatellite(ctx: Ctx, s: SatelliteState): void {
  const t = s.time
  const phase = s.seed * 6.28

  // A bamboo sprig leaning in from behind the lantern.
  const sprig = culm(ctx, 4, 2, 7, 0, phase, t, true, 1.2)
  px(ctx, sprig.x, sprig.y - 1, 1, 1, LEAF_HI)
  px(ctx, sprig.x + 1, sprig.y - 2, 1, 1, LEAF)
  px(ctx, sprig.x - 1, sprig.y, 1, 1, LEAF)
  px(ctx, sprig.x + 1, sprig.y + 1, 1, 1, LEAF_SH)

  // Stone plinth.
  px(ctx, -5, 1, 11, 1, STONE_HI)
  px(ctx, -5, 2, 11, 1, STONE)
  px(ctx, 1, 2, 5, 1, STONE_SH)
  px(ctx, -5, 1, 1, 2, INK)
  px(ctx, 5, 1, 1, 2, INK)
  px(ctx, -5, 3, 11, 1, INK)

  ctx.save()
  ctx.translate(0, Math.round(s.fire * 1.5))

  // Post.
  px(ctx, -2, -3, 5, 4, INK)
  px(ctx, -1, -3, 2, 4, LACQ_HI)
  px(ctx, 1, -3, 1, 4, LACQ_SH)
  // Lantern housing: ink frame, warm paper, mint core.
  px(ctx, -4, -10, 9, 1, INK)
  px(ctx, -4, -9, 1, 5, INK)
  px(ctx, 4, -9, 1, 5, INK)
  px(ctx, -4, -4, 9, 1, INK)
  px(ctx, -3, -9, 7, 5, PAPER_HOT)
  px(ctx, 2, -9, 2, 5, PAPER)
  px(ctx, -3, -5, 7, 1, PAPER_SH)
  px(ctx, -1, -8, 2, 3, MINT_LIGHT)
  px(ctx, 0, -7, 1, 1, MINT_HOT)
  // Roof cap with curled tips.
  px(ctx, -5, -12, 11, 1, INK)
  px(ctx, -5, -11, 11, 1, TILE)
  px(ctx, 0, -11, 5, 1, TILE_SH)
  px(ctx, -4, -12, 3, 1, TILE_HI)
  px(ctx, -6, -11, 1, 1, INK)
  px(ctx, 6, -11, 1, 1, INK)
  px(ctx, -6, -12, 1, 1, GOLD)
  px(ctx, 6, -12, 1, 1, GOLD)
  // Tassel.
  px(ctx, 0, -3, 1, 2, PAPER_SH)
  px(ctx, -1, -1, 3, 1, PAPER_SH)

  // Floating plasma bead above the cap, flaring on every shot.
  const bob = Math.round(Math.sin(t * 2 + phase) * 0.6)
  const by = -14 + bob
  glowIn(ctx, 0, by, Math.round(2 + s.fire * 4), C, 0.36 + s.fire * 0.45, SAT_BOX)
  px(ctx, -1, by, 3, 1, MINT_MID)
  px(ctx, 0, by - 1, 1, 3, MINT_MID)
  px(ctx, 0, by, 1, 1, MINT_HOT)

  if (s.selected) {
    px(ctx, -5, -12, 1, 1, MINT_LIGHT)
    px(ctx, 5, -12, 1, 1, MINT_LIGHT)
  }
  ctx.restore()

  if (s.fire > 0.05) glowIn(ctx, 0, -7, 4, WARM, s.fire * 0.4, SAT_BOX)
}

// ---------------------------------------------------------------------------------------------------------------
// Props

/** A mossy boulder, lit on the upper left. */
function boulder(ctx: Ctx, cx: number, gy: number, rx: number, ry: number, seed: number): void {
  for (let y = Math.floor(gy - ry); y <= gy; y++) {
    const f = (y - (gy - ry)) / Math.max(1, ry)
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (1 - f) * (1 - f) * 0.85)))
    if (half < 1) continue
    px(ctx, cx - half, y, half, 1, STONE)
    px(ctx, cx, y, half, 1, STONE_SH)
    px(ctx, cx - half, y, 1, 1, INK)
    px(ctx, cx + half - 1, y, 1, 1, INK)
    if (f < 0.4) px(ctx, cx - half + 1, y, Math.max(1, half - 1), 1, STONE_HI)
  }
  px(ctx, cx - Math.floor(rx * 0.6), gy + 1, Math.round(rx * 1.2), 1, INK)
  // Moss cap and a couple of speckles.
  for (let i = 0; i < 4; i++) {
    const mx = cx - rx + 1 + Math.floor(rnd(seed, i + 1) * (rx * 2 - 2))
    px(ctx, mx, gy - ry + Math.floor(rnd(seed, i + 9) * 2), 1, 1, i % 2 ? MOSS : MOSS_HI)
  }
}

/** A reed clump: thin culms with a cattail head on the tallest. */
function reeds(ctx: Ctx, x: number, gy: number, n: number, seed: number, time: number): void {
  for (let i = 0; i < n; i++) {
    const bx = x + Math.round((rnd(seed, i + 1) - 0.5) * 6)
    const h = Math.round(3 + rnd(seed, i + 11) * 3)
    const sway = Math.round(Math.sin(time * 1.6 + seed * 8 + i * 1.7) * 0.7)
    const col = i % 2 === 0 ? LEAF : LEAF_SH
    for (let k = 0; k < h; k++) px(ctx, bx + Math.round((sway * k) / h), gy - k, 1, 1, k > h - 3 ? LEAF_HI : col)
    if (i === 0 && h > 4) {
      px(ctx, bx + sway, gy - h - 2, 1, 2, PAPER_SH)
      px(ctx, bx + sway, gy - h - 2, 1, 1, GOLD)
    }
  }
}

function drawProp(ctx: Ctx, s: PropState): void {
  const t = s.time
  const v = rnd(s.seed, 0)

  if (s.size === 0) {
    if (v < 0.42) {
      // A bamboo stand: three culms, the outer two leaning inward.
      for (let i = 0; i < 3; i++) {
        const bx = -2 + i * 2
        const h = 12 + Math.floor(rnd(s.seed, i + 6) * 8)
        const lean = i === 1 ? (rnd(s.seed, 20) > 0.5 ? 1 : -1) : -Math.sign(bx) || 1
        const tip = culm(ctx, bx, 1, h, lean, s.seed * 9 + i * 1.9, t, true, 1.4)
        crown(ctx, tip.x, tip.y, tip.x > 0 ? -1 : 1, s.seed * 7 + i * 2.2, t, true, 2)
      }
      boulder(ctx, 3, 1, 3, 2, s.seed)
      px(ctx, -5, 1, 4, 1, LEAF_SH)
      return
    }
    if (v < 0.74) {
      // Two tall culms with a paper lantern strung between them.
      const a = culm(ctx, -4, 1, 19, 0, s.seed * 8, t, true, 1.2)
      const b = culm(ctx, 4, 1, 17, 0, s.seed * 8 + 2.3, t, true, 1.2)
      crown(ctx, a.x, a.y, 1, s.seed * 5, t, true, 2)
      crown(ctx, b.x, b.y, -1, s.seed * 5 + 1.4, t, true, 2)
      const lx = Math.round((a.x + b.x) / 2)
      px(ctx, a.x, -12, Math.max(1, b.x - a.x), 1, GOLD_SH)
      lantern(ctx, lx, -12, true, s.seed * 6, t, PROP_BOXES[0])
      px(ctx, -5, 1, 4, 1, MOSS)
      px(ctx, 2, 1, 5, 1, MOSS_SH)
      return
    }
    // A weeping bamboo: one culm whose fronds droop down one side.
    const tip = culm(ctx, -1, 1, 21, 1, s.seed * 9, t, true, 1.4)
    crown(ctx, tip.x, tip.y, 1, s.seed * 4, t, true, 2)
    for (let i = 0; i < 3; i++) {
      frond(ctx, tip.x + 1, tip.y + 3 + i * 3, 1, s.seed * 3 + i * 1.1, t, true, 2)
      frond(ctx, tip.x - 1, tip.y + 4 + i * 3, -1, s.seed * 3 + i * 1.6 + 0.5, t, true, 2)
    }
    px(ctx, -3, 1, 4, 1, MOSS)
    px(ctx, 2, 1, 3, 1, MOSS_SH)
    return
  }

  if (s.size === 1) {
    if (v < 0.4) {
      // Mossy boulder with reeds behind it.
      reeds(ctx, -2, -2, 3, s.seed, t)
      boulder(ctx, 0, 1, 5, 3, s.seed)
      return
    }
    if (v < 0.75) {
      // Reed clump in a wet hollow.
      px(ctx, -4, 1, 9, 1, mix(MINT_DEEP, INK, 0.25))
      reeds(ctx, 0, 1, 5, s.seed, t)
      if (rnd(s.seed, 9) > 0.5) px(ctx, -3, 1, 2, 1, MOSS_HI)
      return
    }
    // A small stone lantern, its warm light doubled in the wet ground.
    px(ctx, -4, 1, 9, 1, INK)
    px(ctx, -3, 0, 7, 1, STONE_HI)
    px(ctx, -2, -4, 5, 4, STONE)
    px(ctx, 1, -4, 2, 4, STONE_SH)
    px(ctx, -2, -4, 1, 4, INK)
    px(ctx, 2, -4, 1, 4, INK)
    px(ctx, -3, -8, 7, 1, INK)
    px(ctx, -2, -8, 5, 1, TILE_HI)
    px(ctx, 1, -8, 2, 1, TILE)
    px(ctx, -2, -7, 5, 3, INK)
    px(ctx, -1, -7, 3, 3, PAPER_HOT)
    px(ctx, 1, -6, 1, 1, PAPER)
    px(ctx, -1, -9, 3, 1, TILE)
    glowIn(ctx, 0, -6, 4, WARM, 0.38, PROP_BOXES[1])
    px(ctx, -2, 2, 4, 1, mix(WARM, MINT_DEEP, 0.55))
  } else {
    if (v < 0.34) {
      // Swaying grass tuft.
      for (let i = 0; i < 6; i++) {
        const bx = -3 + i
        const h = 2 + Math.floor(rnd(s.seed, i + 2) * 1.6)
        const sway = Math.round(Math.sin(t * 2.1 + s.seed * 12 + i * 0.9) * 0.8)
        px(ctx, bx, -h, 1, h, i % 2 ? LEAF : LEAF_SH)
        px(ctx, bx + sway, -h - 1, 1, 1, i % 2 ? LEAF_HI : LEAF)
      }
      return
    }
    if (v < 0.68) {
      // Lily pad and a mint flower.
      px(ctx, -3, -1, 6, 1, LEAF_SH)
      px(ctx, -2, -2, 5, 1, LEAF)
      px(ctx, -2, -2, 3, 1, LEAF_HI)
      px(ctx, 1, -2, 1, 1, INK)
      px(ctx, 1, -2, 1, 1, MINT_LIGHT)
      px(ctx, 0, -3, 1, 1, C)
      px(ctx, 2, -3, 1, 1, C)
      px(ctx, 1, -4, 1, 1, MINT_HOT)
      if (Math.sin(t * 1.7 + s.seed * 9) > 0.7) px(ctx, 1, -3, 1, 1, '#ffffff')
      return
    }
    if (v < 0.86) {
      // Pebble cluster.
      px(ctx, -3, -1, 4, 2, STONE)
      px(ctx, -3, -1, 2, 1, STONE_HI)
      px(ctx, 0, -1, 2, 2, STONE_SH)
      px(ctx, 2, -2, 2, 2, STONE)
      px(ctx, 2, -2, 1, 1, STONE_HI)
      px(ctx, -3, 1, 7, 1, INK)
      return
    }
    // A bamboo shoot pushing through the moss.
    px(ctx, -1, -3, 2, 4, BAMBOO)
    px(ctx, -1, -3, 1, 4, BAMBOO_HI)
    px(ctx, -2, -4, 1, 1, BAMBOO_SH)
    px(ctx, 1, -4, 1, 1, BAMBOO_SH)
    px(ctx, -3, 1, 3, 1, MOSS)
    px(ctx, 1, 1, 3, 1, MOSS_SH)
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The plasma pulse

function drawShot(ctx: Ctx, s: ShotState): void {
  // The board's muzzle sits below the jewel; lift the whole flight to it.
  const y0 = s.y0 + SHOT_LIFT
  const dx = s.x1 - s.x0
  const dy = s.y1 - y0
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const nx = -uy
  const ny = ux
  const hx = s.x0 + dx * s.t
  const hy = y0 + dy * s.t

  ctx.save()

  // Comet tail: shortening motes and two side sparks.
  for (let i = 1; i <= 7; i++) {
    const d = i * 2.1
    if (s.t * len < d) break
    const col = i < 2 ? MINT_HOT : i < 4 ? MINT_LIGHT : i < 6 ? C : MINT_DEEP
    px(ctx, hx - ux * d, hy - uy * d, i < 3 ? 2 : 1, i < 3 ? 2 : 1, col)
    if (i % 2 === 0) {
      const side = Math.sin(s.time * 22 + i * 1.9) * (1 + i * 0.3)
      px(ctx, hx - ux * d + nx * side, hy - uy * d + ny * side, 1, 1, i < 4 ? MINT_LIGHT : C)
    }
  }

  // A pulse ring around the head, breathing as it flies.
  const r = 2 + Math.round(Math.sin(s.t * Math.PI) * 2)
  const ringCol = s.t < 0.5 ? MINT_LIGHT : C
  px(ctx, hx - r, hy, 1, 1, ringCol)
  px(ctx, hx + r, hy, 1, 1, ringCol)
  px(ctx, hx, hy - r, 1, 1, ringCol)
  px(ctx, hx, hy + r, 1, 1, ringCol)
  if (r > 2) {
    px(ctx, hx - r + 1, hy - 1, 1, 1, MINT_DEEP)
    px(ctx, hx + r - 1, hy + 1, 1, 1, MINT_DEEP)
  }

  // Head: a mint diamond with a hot white heart.
  px(ctx, hx - 2, hy, 5, 1, C)
  px(ctx, hx - 1, hy - 1, 3, 3, MINT_LIGHT)
  px(ctx, hx, hy - 2, 1, 5, C)
  px(ctx, hx - 1, hy, 2, 1, MINT_HOT)
  px(ctx, hx, hy - 1, 1, 2, MINT_HOT)
  px(ctx, hx, hy, 1, 1, '#ffffff')
  glow(ctx, hx, hy, 4, C, 0.55)

  // Launch bloom at the jewel.
  if (s.t < 0.22) {
    const k = 1 - s.t / 0.22
    glow(ctx, s.x0, y0, Math.round(2 + k * 4), MINT_LIGHT, k * 0.7)
    px(ctx, s.x0 - 1, y0, 3, 1, MINT_HOT)
    px(ctx, s.x0, y0 - 1, 1, 3, MINT_HOT)
  }

  // Impact: an expanding mint ring with four escaping sparks.
  if (s.t > 0.74) {
    const k = (s.t - 0.74) / 0.26
    const rr = 2 + Math.round(k * 7)
    ctx.globalAlpha = 1 - k * 0.7
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + k * 0.4
      px(ctx, s.x1 + Math.cos(a) * rr, s.y1 + Math.sin(a) * rr * 0.6, i % 3 === 0 ? 2 : 1, 1,
        i % 3 === 0 ? MINT_HOT : i % 2 === 0 ? MINT_LIGHT : C)
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4
      const d = k * (5 + i * 2)
      px(ctx, s.x1 + Math.cos(a) * d, s.y1 + Math.sin(a) * d * 0.7, 1, 1, i % 2 ? MINT_LIGHT : MINT_HOT)
    }
    ctx.globalAlpha = 1
    glow(ctx, s.x1, s.y1, 3 + Math.round(k * 3), C, (1 - k) * 0.6)
  }

  ctx.restore()
}

// ---------------------------------------------------------------------------------------------------------------
// The territory

const territory: Territory = {
  name: 'DeepSeek',
  color: C,
  ability: 'Mist Pulse',
  description:
    'Always strikes the virus with the most health left, and hits it for 1.65x damage while it is still at 65% health or more.',
  damage: 8,
  interval: 0.8,
  effect: 'pulse',
  biome: {
    ground: ['#0c3a3b', '#17695c', '#2fa87c'],
    cliff: ['#0f2e33', '#265650', '#4f8a72'],
    speck: '#a9ffe0',
  },
  drawTower,
  drawSatellite,
  drawProp,
  drawShot,
}

export default territory
