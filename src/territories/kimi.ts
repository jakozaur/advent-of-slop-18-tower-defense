// Kimi K3's territory: a chilly ice citadel. Effect: slow.
// Hand-pixelled crystal keep on a snowy crag, frozen pines, blue frost.
// Contract and scale: src/territory.ts. Tower canvas x -18..18, y -52..6.
// Upgrades: 0 dormant and dark, 1 lit windows, 2 turret lights, 3 pennants,
// 4 brighter glow, 5 orbiting frost runes, 6 blazing halo and six runes.

import { INK, glow, mix, px, rnd, sprite } from '../territory'
import type { Ctx, PropState, SatelliteState, ShotState, Territory, TowerState } from '../territory'

const COLOR = '#7ee2ff'

// One shared hand: k outline, C/c crystal, w/s snow, h/b/d ice wall,
// g window light, D doorway, i icicle, N/n pine needle, T trunk, R/r/q rock.
const PALETTE = {
  k: INK,
  C: '#d2f7ff',
  c: '#5fd2f0',
  w: '#eef7ff',
  s: '#c2d9f2',
  h: '#8fc6ef',
  b: '#4a7ec2',
  d: '#27436f',
  g: '#bff0ff',
  D: '#16263f',
  i: '#d8f4ff',
  N: '#3f8296',
  n: '#23566b',
  T: '#4a3a2e',
  R: '#7d9cbf',
  r: '#54708f',
  q: '#33465e',
} as const

// Dormant (compute 0): the citadel sleeps, crystal and windows go dark.
const DARK = {
  ...PALETTE,
  C: mix(PALETTE.C, INK, 0.45),
  c: mix(PALETTE.c, INK, 0.45),
  g: mix(PALETTE.g, INK, 0.6),
  i: mix(PALETTE.i, INK, 0.3),
}

// The citadel, 25 wide by 50 tall, stamped at (-12, -50): spire tip (0, -50).
const TOWER: readonly string[] = [
  '............k............',
  '...........kCk...........',
  '...........kCk...........',
  '..........kCcCk..........',
  '..........kCcCk..........',
  '..........kCcCk..........',
  '.........kCcCcCk.........',
  '.........kCcCcCk.........',
  '..........kCcCk..........',
  '..........kCcCk..........',
  '.........kkkkkkk.........',
  '.......kwwwwwwwwwk.......',
  '........khhbbbddk........',
  '...k....khhbbbddk....k...',
  '..kCk...khhbgbddk...kCk..',
  '..kck...khhgggddk...kck..',
  '..kck...khhgggddk...kck..',
  '.kkkkk..khhgggddk..kkkkk.',
  '.khbdk..khhbbbddk..khbdk.',
  '.khbdk..khhbbbddk..khbdk.',
  '.khbdk..khhbbbddk..khbdk.',
  '.khbdk..khhbbbddk..khbdk.',
  '.khbdkwwwwwwwwwwwwwkhbdk.',
  '.khbdkkhhbbbbbbdddkkhbdk.',
  '.khbdkkhhbbbbbbdddkkhbdk.',
  '.khgdkkhggbbbbbggdkkhgdk.',
  '.khgdkkhggbbbbbggdkkhgdk.',
  '.khgdkkhggbbbbbggdkkhgdk.',
  '.khbdkkhhbbbbbbdddkkhbdk.',
  '.khbdkkhhbbbbbbdddkkhbdk.',
  '.khbdkkhhbbkDkbbddkkhbdk.',
  '.khbdkkhhbkDDDkbddkkhbdk.',
  '.khbdkkhhbkDDDkbddkkhbdk.',
  '.khbdkkhhbkDDDkbddkkhbdk.',
  '.khbdkkhhbkDDDkbddkkhbdk.',
  '.khbdkkhhbkDDDkbddkkhbdk.',
  'kwwwwwwwwwwwwwwwwwwwwwwwk',
  'khhhhbbbbbbbbbbbbbbbddddk',
  'khhhkbbbbbbbkbbbbbbbkdddk',
  'khhhkbbbbbbbkbbbbbbbkdddk',
  'khhhhbbbbbkDDDkbbbbbddddk',
  'khhhhbbbbbkDDDkbbbbbddddk',
  'khhhhbbbbbkDDDkbbbbbddddk',
  'khhhhbbbbbkDDDkbbbbbddddk',
  'kwwiwwwwiwwwwwwwiwwwwiwwk',
  'kwwiwwwwwwwwwwwwiwwwwwwwk',
  'kwwwwwwsswwwwwwwsswwwwwwk',
  'kwwwwwsswwwwwwwwwsswwwwwk',
  'ksssssssssssssssssssssssk',
  '.kkkkkkkkkkkkkkkkkkkkkkk.',
]

// A frost pylon satellite, 7 wide by 11 tall, stamped at (-3, -11).
const SATELLITE: readonly string[] = [
  '...k...',
  '..kCk..',
  '..kCk..',
  '.kCcCk.',
  '.kCcCk.',
  '.kCcCk.',
  '.kCcCk.',
  '..kCk..',
  '.kkkkk.',
  '.kbbbk.',
  'kwwwwwk',
]

// Tall props: a frozen pine (9 x 13) and a crystal cluster (7 x 8).
const PINE: readonly string[] = [
  '....k....',
  '...kwk...',
  '...kNk...',
  '..kNNNk..',
  '..kwwwk..',
  '.kNNNnnk.',
  '.kNNNnnk.',
  '.kwwwwwk.',
  'kNNNNnnnk',
  'kNNNNnnnk',
  '...kTk...',
  '...kTk...',
  '..kkTkk..',
]

const CLUSTER: readonly string[] = [
  '..k....',
  '.kCk.k.',
  '.kCkkCk',
  'kCcCkCk',
  'kCcCkCk',
  'kCcCkCk',
  '.kkkkk.',
  'kwwwwwk',
]

// Medium props: a snowy boulder and a frost bush (both 9 x 5).
const BOULDER: readonly string[] = [
  '..kkkkk..',
  '.kwwwwwk.',
  '.kRrrrqk.',
  'kRrrrrqqk',
  '.kkkkkkk.',
]

const BUSH: readonly string[] = [
  '..k.k.k..',
  '.kCkCkCk.',
  '.kccccck.',
  'kccccccck',
  '.kkkkkkk.',
]

// Small props: a crystal shard (5 x 4) and a pebble (5 x 3).
const SHARD: readonly string[] = [
  '..k..',
  '.kCk.',
  '.kCk.',
  'kkCkk',
]

const PEBBLE: readonly string[] = [
  '.kkk.',
  'kRrqk',
  '.kkk.',
]

// Frost runes orbiting the spire; the back half is stamped before the keep.
function runes(ctx: Ctx, t: number, n: number, front: boolean): void {
  for (let i = 0; i < n; i++) {
    const a = t * 1.2 + (i * Math.PI * 2) / n
    if (Math.sin(a) < 0 === front) continue
    const x = Math.cos(a) * 8
    const y = -45 + Math.sin(a) * 3
    px(ctx, x - 1, y - 1, 2, 2, PALETTE.C)
    glow(ctx, x, y, 2, COLOR, 0.45)
  }
}

// A pennant on the upper ledge, cloth fluttering outward in the wind.
function banner(ctx: Ctx, x: number, t: number, dir: 1 | -1, phase: number): void {
  px(ctx, x, -43, 1, 5, INK)
  for (let row = 0; row < 3; row++) {
    const y = -43 + row + Math.round(Math.sin(t * 4 + phase + row * 1.2))
    const len = 3 - row
    for (let c = 1; c <= len; c++) {
      const col = c === len ? INK : row === 0 && c === 1 ? PALETTE.C : PALETTE.c
      px(ctx, x + dir * c, y, 1, 1, col)
    }
  }
}

function drawTower(ctx: Ctx, s: TowerState): void {
  const t = s.time
  const dormant = s.compute <= 0

  const runeCount = s.compute >= 6 ? 6 : 4
  if (!dormant && s.compute >= 5) runes(ctx, t, runeCount, false)

  // Recoil: the whole keep dips as it fires.
  ctx.save()
  ctx.translate(0, Math.round(s.fire * 1.5))
  sprite(ctx, TOWER, dormant ? DARK : PALETTE, -12, -50)
  ctx.restore()

  if (dormant) {
    // Snow settles on the sleeping spires.
    px(ctx, 0, -50, 1, 1, PALETTE.w)
    px(ctx, -9, -37, 1, 1, PALETTE.w)
    px(ctx, 9, -37, 1, 1, PALETTE.w)
  } else {
    if (s.compute >= 3) {
      banner(ctx, -5, t, -1, 0)
      banner(ctx, 5, t, 1, 1.9)
    }

    // Lit windows breathe with a slow cyan light.
    const flick = 0.5 + 0.18 * Math.sin(t * 2.3) + (s.compute >= 4 ? 0.2 : 0)
    glow(ctx, 0, -34, 3, COLOR, flick)
    glow(ctx, -3.5, -24, 2, COLOR, flick * 0.7)
    glow(ctx, 3.5, -24, 2, COLOR, flick * 0.7)
    if (s.compute >= 2) {
      glow(ctx, -9, -24, 1.5, COLOR, flick * 0.5)
      glow(ctx, 9, -24, 1.5, COLOR, flick * 0.5)
    }

    // The frost orb at the spire tip leans toward its mark.
    const aimLen = Math.hypot(s.aimX, s.aimY)
    const ox = aimLen > 0 ? (s.aimX / aimLen) * 2 : 0
    const orbY = Math.min(-49, Math.max(-51, -51 + (aimLen > 0 ? (s.aimY / aimLen) * 1.5 : 0)))
    px(ctx, ox - 1, orbY - 1, 2, 2, PALETTE.C)
    glow(ctx, ox, orbY + 3, 2 + s.compute * 0.3, COLOR, 0.5 + 0.3 * Math.sin(t * 2.1))

    // Muzzle flash on fire.
    if (s.fire > 0) glow(ctx, ox, orbY + 3, 2.4 * s.fire + 2, '#eafcff', s.fire)

    // Blazing halo at full compute.
    if (s.compute >= 6) glow(ctx, 0, -44, 7, COLOR, 0.22 + 0.08 * Math.sin(t * 1.7))

    if (s.compute >= 5) runes(ctx, t, runeCount, true)
  }

  if (s.selected) {
    glow(ctx, 0, 0, 6, COLOR, 0.22 + 0.08 * Math.sin(t * 3))
    ctx.save()
    for (let i = 0; i < 3; i++) {
      const cyc = (t * 9 + i * 6) % 18
      ctx.globalAlpha = 1 - cyc / 18
      px(ctx, [-8, 8, 0][i]!, -2 - cyc, 1, 1, PALETTE.C)
    }
    ctx.restore()
  }
}

function drawSatellite(ctx: Ctx, s: SatelliteState): void {
  ctx.save()
  ctx.translate(0, Math.round(s.fire * 1.5))
  sprite(ctx, SATELLITE, PALETTE, -3, -11)
  ctx.restore()
  px(ctx, -4, 0, 9, 1, PALETTE.w)
  px(ctx, -3, 1, 7, 1, PALETTE.s)
  const pulse = 0.45 + 0.3 * Math.sin(s.time * 2.4 + s.seed * 6.28)
  glow(ctx, 0, -11, 2.5, COLOR, pulse)
  if (s.fire > 0) glow(ctx, 0, -11, 4 * s.fire + 1, '#eafcff', s.fire)
  if (s.selected) glow(ctx, 0, 0, 3, COLOR, 0.25)
}

function drawProp(ctx: Ctx, s: PropState): void {
  const v = rnd(s.seed, 3)
  if (s.size === 0) {
    if (v < 0.62) {
      sprite(ctx, PINE, PALETTE, -4, -13)
      px(ctx, -3, 0, 7, 1, PALETTE.w)
    } else {
      sprite(ctx, CLUSTER, PALETTE, -3, -8)
      px(ctx, -3, 0, 7, 1, PALETTE.w)
      glow(ctx, -1, -7, 2, COLOR, 0.3 + 0.2 * Math.sin(s.time * 2 + s.seed * 9))
    }
    return
  }
  if (s.size === 1) {
    if (v < 0.5) {
      sprite(ctx, BOULDER, PALETTE, -4, -5)
    } else {
      sprite(ctx, BUSH, PALETTE, -4, -5)
      if (Math.sin(s.time * 2.6 + s.seed * 11) > 0.55) px(ctx, 1, -5, 1, 1, PALETTE.C)
    }
    return
  }
  if (v < 0.5) {
    sprite(ctx, SHARD, PALETTE, -2, -4)
    if (Math.sin(s.time * 3.2 + s.seed * 13) > 0.5) px(ctx, 0, -4, 1, 1, '#ffffff')
  } else {
    sprite(ctx, PEBBLE, PALETTE, -2, -3)
  }
}

// A streaking ice shard with a fading frost trail and a snowy impact burst.
function drawShot(ctx: Ctx, s: ShotState): void {
  const x = s.x0 + (s.x1 - s.x0) * s.t
  const y = s.y0 + (s.y1 - s.y0) * s.t
  const dx = s.x1 - s.x0
  const dy = s.y1 - s.y0
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  ctx.save()
  for (let i = 1; i <= 3; i++) {
    ctx.globalAlpha = 0.4 * (1 - i / 4)
    px(ctx, x - ux * i * 2.5 - 1, y - uy * i * 2.5 - 1, 2, 2, PALETTE.c)
  }
  ctx.restore()
  px(ctx, x - ux * 4 - 1, y - uy * 4 - 1, 2, 2, INK)
  px(ctx, x - ux * 2 - 1, y - uy * 2 - 1, 2, 2, PALETTE.c)
  px(ctx, x - 1, y - 1, 2, 2, PALETTE.C)
  px(ctx, x + ux * 1.5, y + uy * 1.5, 1, 1, '#ffffff')
  if (s.t < 0.15) glow(ctx, s.x0, s.y0, 4, '#eafcff', 1 - s.t / 0.15)
  if (s.t > 0.8) {
    const k = (s.t - 0.8) / 0.2
    glow(ctx, s.x1, s.y1, 3, COLOR, k)
    ctx.save()
    ctx.globalAlpha = k
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.6
      px(ctx, s.x1 + Math.cos(a) * k * 5, s.y1 + Math.sin(a) * k * 5, 1, 1, PALETTE.w)
    }
    ctx.restore()
  }
}

const kimi: Territory = {
  name: 'Kimi',
  color: COLOR,
  ability: 'Frostbite',
  description:
    'Slows the leader. Runners take 25% more damage and stay chilled longer.',
  damage: 12,
  interval: 1.2,
  effect: 'slow',
  biome: {
    ground: ['#a9c4e4', '#d9eafa', '#f7fcff'],
    cliff: ['#16233f', '#2e4a75', '#6b93c4'],
    speck: '#a5ecff',
  },
  drawTower,
  drawSatellite,
  drawProp,
  drawShot,
}

export default kimi
