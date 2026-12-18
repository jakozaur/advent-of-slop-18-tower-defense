// GLM: the Mesa Rail Citadel. A terraced red sandstone keep on a desert
// mesa, crowned by a floating jade crystal that charges a rail lance. One
// shot pierces every enemy in the lane, and armored shells crack widest.
import { type Ctx, glow, INK, mix, px, rnd, sprite, type Territory } from '../territory'

// Signature jade and the tones it pulses between.
const JADE = '#3dffa2'
const JADE_DIM = '#1d7a54'
const JADE_RAIL = '#2fd487'
const JADE_LIT = '#a8ffd4'
const JADE_HOT = '#eafff4'

// Red sandstone, four tones.
const ROCK_DEEP = '#43201a'
const ROCK_SHADOW = '#5f2d22'
const ROCK_BASE = '#a04a32'
const ROCK_LIT = '#c96a45'
const ROCK_TOP = '#e89a6a'

// Agave greens and dry grass gold.
const AGAVE_DARK = '#37543b'
const AGAVE_BASE = '#55854f'
const AGAVE_LIT = '#8fb87c'
const GRASS = '#d8b46a'
const GRASS_DARK = '#a8854a'

// Door and unlit windows.
const DARK = '#241a2e'

// Window spots on the keep, lit from the top down as compute rises.
const WINDOWS: readonly (readonly [number, number])[] = [
  [-5, -31], [3, -31], [-1, -18], [-8, -18], [6, -18],
]

// Banner cloth, two flap frames.
const PENNANT_A = ['oooooo', 'oJJJJo', 'oJJJo.', 'oJoo..', 'oooo..']
const PENNANT_B = ['oooooo', 'oJJJJo', 'oJJJJo', 'oJJoo.', 'oooo..']

// One chunk of dressed sandstone: INK outline, bright top face, lit left and
// shaded right, eroded strata seams. (x, y) is the top left of the top face.
function block(ctx: Ctx, x: number, y: number, w: number, h: number, strata = 0): void {
  px(ctx, x - 1, y - 1, w + 2, 1, INK)
  px(ctx, x - 1, y, 1, h + 1, INK)
  px(ctx, x + w, y, 1, h + 1, INK)
  px(ctx, x - 1, y + h, w + 2, 1, INK)
  px(ctx, x, y, w, 2, ROCK_TOP)
  const lit = Math.round(w * .38)
  const shade = Math.round(w * .3)
  px(ctx, x, y + 2, lit, h - 2, ROCK_LIT)
  px(ctx, x + lit, y + 2, w - lit - shade, h - 2, ROCK_BASE)
  px(ctx, x + w - shade, y + 2, shade, h - 2, ROCK_SHADOW)
  for (let k = y + 4 + strata; k < y + h - 1; k += 4) {
    for (let i = 0; i < w; i++) {
      if ((i + k) % 5 !== 2) px(ctx, x + i, k, 1, 1, i < lit ? ROCK_SHADOW : ROCK_DEEP)
    }
  }
}

// A crenellation stub, 3 wide and 3 tall.
function merlon(ctx: Ctx, x: number, y: number): void {
  px(ctx, x - 1, y - 1, 5, 1, INK)
  px(ctx, x - 1, y, 1, 4, INK)
  px(ctx, x + 3, y, 1, 4, INK)
  px(ctx, x - 1, y + 3, 5, 1, INK)
  px(ctx, x, y, 3, 1, ROCK_TOP)
  px(ctx, x, y + 1, 1, 2, ROCK_LIT)
  px(ctx, x + 1, y + 1, 2, 2, ROCK_SHADOW)
}

// A small lying rock, w wide.
function rock(ctx: Ctx, x: number, y: number, w: number): void {
  px(ctx, x, y, w, 2, ROCK_BASE)
  px(ctx, x, y, w, 1, ROCK_LIT)
  px(ctx, x + w - 1, y + 1, 1, 1, ROCK_SHADOW)
}

// An agave rosette. (x, y) is the base centre, h the spear length. A jade
// heart glints slowly near the base.
function agave(ctx: Ctx, x: number, y: number, h: number, phase: number, time: number): void {
  for (let i = 0; i < h; i++) {
    px(ctx, x - 1, y - i, 2, 1, i === h - 1 ? AGAVE_LIT : i < 2 ? AGAVE_DARK : AGAVE_BASE)
  }
  const spread = Math.max(2, Math.round(h * .45))
  for (let i = 1; i < h - 1; i++) {
    const off = Math.max(1, Math.round((i / (h - 1)) * spread))
    px(ctx, x - off, y - i, 2, 1, i < 2 ? AGAVE_DARK : AGAVE_BASE)
    px(ctx, x + off - 1, y - i, 2, 1, i >= h - 3 ? AGAVE_LIT : AGAVE_BASE)
  }
  const g = mix(JADE_DIM, JADE_LIT, .5 + .5 * Math.sin(time * 1.3 + phase))
  px(ctx, x - 1, y - Math.min(2, h - 1), 2, 1, g)
}

// A tapering striped hoodoo, 3 or 4 stacked slabs.
function hoodoo(ctx: Ctx, seed: number): void {
  let w = 6 + Math.round(rnd(seed, 1) * 2)
  let y = 0
  const tiers = 3 + (rnd(seed, 2) > .5 ? 1 : 0)
  for (let k = 0; k < tiers; k++) {
    const hh = 3 + Math.round(rnd(seed, 10 + k) * 2)
    block(ctx, -Math.round(w / 2), y - hh, w, hh, k)
    y -= hh
    w = Math.max(3, w - 1 - (rnd(seed, 20 + k) > .5 ? 1 : 0))
  }
  px(ctx, -1, y + 2, 1, 1, JADE_RAIL) // a glinting mineral vein
}

// A roundish boulder with a crack.
function boulder(ctx: Ctx, seed: number): void {
  const w = 5 + Math.round(rnd(seed, 1) * 2)
  const h = 3 + (rnd(seed, 2) > .5 ? 1 : 0)
  const x = -Math.round(w / 2)
  px(ctx, x - 1, -h - 1, w + 2, 1, INK)
  px(ctx, x - 1, -h, 1, h + 2, INK)
  px(ctx, x + w, -h, 1, h + 2, INK)
  px(ctx, x - 1, 1, w + 2, 1, INK)
  px(ctx, x, -h, w, 1, ROCK_TOP)
  const lit = Math.round(w * .45)
  px(ctx, x, -h + 1, lit, h, ROCK_LIT)
  px(ctx, x + lit, -h + 1, w - lit - 1, h, ROCK_BASE)
  px(ctx, x + w - 1, -h + 1, 1, h, ROCK_SHADOW)
  px(ctx, x + 2, -1, 1, 1, ROCK_DEEP)
  if (rnd(seed, 3) > .6) px(ctx, x + w + 1, -1, 2, 2, ROCK_BASE)
}

const territory: Territory = {
  name: 'GLM',
  color: JADE,
  ability: 'Jade Lance',
  description: 'Pierces every virus in range. Hits armored viruses hardest.',
  damage: 25,
  interval: 2.5,
  effect: 'pierce',
  biome: {
    ground: ['#96683f', '#c89b62', '#eac98f'],
    cliff: ['#5a2a1e', '#9c4a30', '#cf7a4e'],
    speck: '#ffe9ac',
  },

  drawTower(ctx, s) {
    const lit = s.compute > 0
    // terraces, wide to narrow, then crenellations
    block(ctx, -14, -9, 28, 11, 0)
    block(ctx, -10, -23, 20, 17, 1)
    block(ctx, -8, -35, 16, 15, 2)
    merlon(ctx, -8, -38)
    merlon(ctx, 5, -38)
    // gate
    px(ctx, -4, -8, 8, 1, INK)
    px(ctx, -4, -7, 1, 9, INK)
    px(ctx, 3, -7, 1, 9, INK)
    px(ctx, -3, -7, 6, 8, DARK)
    px(ctx, -3, -7, 6, 1, ROCK_DEEP)
    // windows, lit from the top down as compute rises
    const litWindows = Math.round((s.compute * WINDOWS.length) / 6)
    WINDOWS.forEach(([wx, wy], k) => {
      px(ctx, wx - 1, wy - 1, 4, 5, INK)
      px(ctx, wx, wy, 2, 3, k < litWindows ? JADE_LIT : DARK)
      if (k < litWindows) px(ctx, wx, wy + 2, 2, 1, JADE_HOT)
    })
    // banner pole and flapping pennant
    px(ctx, -12, -25, 2, 17, '#6b4a2f')
    px(ctx, -12, -25, 1, 17, '#8a6238')
    px(ctx, -12, -26, 2, 1, INK)
    const cloth = s.compute === 0 ? '#565661' : s.compute >= 5 ? JADE_LIT : JADE
    sprite(ctx, Math.floor(s.time / .7) % 2 === 0 ? PENNANT_A : PENNANT_B, { o: INK, J: cloth }, -11, -25)
    // lance mount
    block(ctx, -3, -39, 6, 5, 0)
    // a grain of drifting sand
    px(ctx, Math.round(Math.sin(s.time * .6) * 9), -16 + Math.round(Math.sin(s.time * .9) * 2), 1, 1, '#d9a877')
    // the floating jade crystal that charges the lance
    const bob = Math.round(Math.sin(s.time * 1.6) * 1.2)
    const cy = -41 + bob
    const pulse = .5 + .5 * Math.sin(s.time * 2.2)
    const core = lit ? mix(JADE_DIM, JADE_HOT, .45 + pulse * .35 + s.compute * .04) : '#4a5a50'
    px(ctx, -1, cy, 3, 1, core)
    px(ctx, 0, cy - 1, 1, 3, core)
    px(ctx, -1, cy - 1, 1, 1, lit ? JADE_LIT : '#5a6a60')
    if (lit) glow(ctx, 0, cy, 2 + s.compute * .7 + pulse * 1.2, JADE, .22 + s.compute * .1 + (s.selected ? .08 : 0))
    // the rail lance, aimed at the most recent target
    let vx = s.aimX
    let vy = s.aimY - cy
    if (vx === 0 && vy === 0) { vx = 1; vy = -.35 }
    const vl = Math.hypot(vx, vy)
    const ux = vx / vl
    const uy = vy / vl
    // long enough to read, short enough to stay in the box
    const length = Math.max(6, Math.min(
      12 + s.compute,
      ux === 0 ? 99 : Math.floor(17 / Math.abs(ux)),
      uy === 0 ? 99 : Math.floor(uy > 0 ? 46 / uy : 10 / -uy),
    ))
    const recoil = Math.round(s.fire * 2)
    const railA = lit ? JADE : '#3f7a62'
    const railB = lit ? JADE_RAIL : '#2d5947'
    for (let i = 2; i <= length; i++) {
      const bx = Math.round(ux * (i - recoil))
      const by = Math.round(cy + uy * (i - recoil))
      px(ctx, bx, by, 2, 2, i % 2 ? railA : railB)
      if (lit && (i + Math.floor(s.time * 4)) % 4 === 0) px(ctx, bx, by, 2, 1, JADE_LIT)
    }
    const tipX = Math.round(ux * (length - recoil))
    const tipY = Math.round(cy + uy * (length - recoil))
    px(ctx, tipX, tipY, 2, 2, lit ? JADE_LIT : '#5a8f7a')
    if (s.fire > 0) {
      px(ctx, tipX, tipY, 2, 2, JADE_HOT)
      const radius = Math.min(3 + s.fire * 5, 18 - Math.abs(tipX + 1), tipY + 53)
      if (radius > 0) glow(ctx, tipX + 1, tipY + 1, radius, JADE, .3 + s.fire * .6)
      if (s.fire > .55) {
        const sx = Math.round(tipX + ux * 3)
        const sy = Math.round(tipY + uy * 3)
        px(ctx, Math.max(-17, Math.min(17, sx)), Math.max(-51, Math.min(5, sy)), 1, 1, JADE_HOT)
        const sx2 = Math.round(tipX + ux * 5)
        const sy2 = Math.round(tipY + uy * 5) + 1
        px(ctx, Math.max(-17, Math.min(17, sx2)), Math.max(-51, Math.min(5, sy2)), 1, 1, JADE_LIT)
      }
    }
    // sparks orbiting the crystal when the keep runs hot
    if (s.compute >= 4) {
      for (let k = 0; k < 2; k++) {
        const a = s.time * 1.7 + k * Math.PI
        px(ctx, Math.round(Math.cos(a) * 8), Math.round(cy + Math.sin(a) * 3), 1, 1, JADE_LIT)
      }
    }
    // base dressing
    rock(ctx, -13, 3, 3)
    rock(ctx, 7, 4, 2)
    rock(ctx, 12, 2, 3)
    agave(ctx, -11, 5, 5, 0, s.time)
    agave(ctx, 10, 5, 6, 2.1, s.time)
  },

  drawSatellite(ctx, s) {
    const h = 8 + Math.round(rnd(s.seed, 1) * 2)
    // plinth
    px(ctx, -3, -1, 6, 2, ROCK_BASE)
    px(ctx, -3, -1, 4, 1, ROCK_LIT)
    px(ctx, 1, 0, 2, 1, ROCK_SHADOW)
    // shaft: lit left, base middle, shadow right
    px(ctx, -3, -3 - h, 6, 1, INK)
    px(ctx, -3, -2 - h, 1, h + 1, INK)
    px(ctx, 2, -2 - h, 1, h + 1, INK)
    px(ctx, -2, -2 - h, 4, 1, ROCK_TOP)
    px(ctx, -2, -1 - h, 2, h, ROCK_LIT)
    px(ctx, 0, -1 - h, 1, h, ROCK_BASE)
    px(ctx, 1, -1 - h, 1, h, ROCK_SHADOW)
    // pulsing rune on the lit face
    const pulse = .5 + .5 * Math.sin(s.time * 2 + s.seed * 6.28)
    const rune = mix(JADE_DIM, JADE_LIT, .3 + pulse * .5 + (s.selected ? .2 : 0))
    const ry = -h + 1 + Math.round(rnd(s.seed, 2) * (h - 4))
    px(ctx, -2, ry, 2, 1, rune)
    px(ctx, -2, ry + 2, 2, 1, rune)
    px(ctx, -2, ry + 1, 1, 1, JADE_HOT)
    // the jade tip crystal
    const flick = .5 + .5 * Math.sin(s.time * 2.6 + s.seed * 9)
    const core = mix(JADE, JADE_HOT, .25 + flick * .35 + s.fire * .4)
    px(ctx, -1, -4 - h, 2, 2, core)
    px(ctx, -1, -4 - h, 1, 1, JADE_HOT)
    glow(ctx, 0, -3 - h, Math.min(13 - h, 2 + s.fire * 3 + flick), JADE, .3 + s.fire * .5)
    if (s.fire > .5) {
      px(ctx, -3, -4 - h, 1, 1, JADE_HOT)
      px(ctx, 2, -4 - h, 1, 1, JADE_HOT)
    }
    // dressing
    if (rnd(s.seed, 3) > .5) px(ctx, 3, 0, 2, 1, ROCK_BASE)
    if (rnd(s.seed, 4) > .6) px(ctx, -5, 0, 1, 1, GRASS_DARK)
  },

  drawProp(ctx, s) {
    const r = rnd(s.seed, 0)
    if (s.size === 0) {
      if (r < .55) {
        hoodoo(ctx, s.seed)
      } else {
        const h = 9 + Math.round(rnd(s.seed, 1) * 3)
        agave(ctx, 0, 0, h, s.seed * 6.28, s.time)
        if (r > .82) {
          // once in a lifetime, the agave sends up a bloom stalk
          const sh = 7 + Math.round(rnd(s.seed, 2) * 3)
          for (let i = 0; i < sh; i++) {
            px(ctx, (i % 2) - 1, -h - i, 1, 1, i < 2 ? AGAVE_BASE : '#7a9367')
          }
          px(ctx, -2, -h - sh, 1, 2, '#ffd978')
          px(ctx, 1, -h - sh + 1, 1, 2, '#ffd978')
          px(ctx, -1, -h - sh - 1, 1, 2, '#ffe9ac')
        }
      }
    } else if (s.size === 1) {
      if (r < .5) boulder(ctx, s.seed)
      else agave(ctx, 0, 0, 6 + Math.round(rnd(s.seed, 1) * 3), s.seed * 6.28, s.time)
    } else if (r < .4) {
      // dry grass tuft with a slow sway
      const sway = Math.round(Math.sin(s.time * 1.1 + s.seed * 6.28) * .9)
      px(ctx, -2, -2, 1, 2, GRASS_DARK)
      px(ctx, sway, -3, 1, 3, GRASS)
      px(ctx, 2, -2, 1, 2, GRASS_DARK)
      px(ctx, 1, -1, 1, 1, GRASS)
    } else if (r < .75) {
      // pebble
      px(ctx, -1, -1, 3, 2, ROCK_BASE)
      px(ctx, -1, -1, 2, 1, ROCK_LIT)
      px(ctx, 1, 0, 1, 1, ROCK_SHADOW)
    } else {
      // agave sprout
      px(ctx, -1, -2, 2, 2, AGAVE_BASE)
      px(ctx, -1, -2, 2, 1, AGAVE_LIT)
      px(ctx, 0, -3, 1, 1, AGAVE_LIT)
    }
  },

  drawShot(ctx, s) {
    const dx = s.x1 - s.x0
    const dy = s.y1 - s.y0
    const dist = Math.hypot(dx, dy) || 1
    // the bolt grows out of the muzzle, then flies
    const tail = Math.min(10, dist * .6, s.t * dist)
    for (let i = 0; i <= tail; i++) {
      const p = s.t - i / dist
      const x = Math.round(s.x0 + dx * p)
      const y = Math.round(s.y0 + dy * p)
      px(ctx, x, y, 2, 2, i === 0 ? JADE_HOT : i < 3 ? JADE_LIT : i < 7 ? JADE : JADE_RAIL)
    }
    glow(ctx, Math.round(s.x0 + dx * s.t), Math.round(s.y0 + dy * s.t), 2 + s.t * 2, JADE, .45)
  },
}

export default territory
