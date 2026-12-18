# Territories

The map is one pixel-art diorama: eight small islands in a midnight sea (four across, two down), joined by bridges,
with one pale road looping through all of them. Each model owns one island. This file is the contract for the module that describes it.

- Contract types and helpers: `src/territory.ts`
- Reference implementation: `src/territories/fable.ts`
- Art-only preview while you work: `pnpm dev`, then open `board.html` (add `?solo=<index>` to zoom on one island,
  `?compute=6` to force an upgrade level)

## Who does what

The board draws the sea, island shape, cliffs, road, bridges, portal, cyan crystals, enemies, drop shadows, the knoll
under your tower, the nameplate and the selection ring. You supply:

1. Combat numbers and text.
2. A biome palette. The board paints your island with it.
3. Three draw functions: tower, satellite defense, scenery prop. Optionally a projectile.

One file: `src/territories/<name>.ts`, `export default` a `Territory`. Edit nothing else.

## Slots

Clockwise from the top left: four across the top, then back along the bottom. Hues and biomes below are assigned so
the eight islands read as eight places; keep the hue family, pick your own exact hexes.

| # | File | Effect | Biome | Signature hue |
| - | ---- | ------ | ----- | ------------- |
| 0 | `fable.ts` | `splash` | lush emerald meadow, conifers, wildflowers | amber `#ffa033` |
| 1 | `grok.ts` | `chain` | storm highland: dark basalt, violet heather, lightning rods | electric yellow `#ffe94a` |
| 2 | `kimi.ts` | `slow` | frozen tundra: snow, ice shards, frosted pines | ice blue `#7fd8ff` |
| 3 | `deepseek.ts` | `pulse` | lush bamboo wetland: reeds, lily ponds, mossy stones | mint turquoise `#3df2c4` |
| 4 | `mistral.ts` | `gust` | autumn windmill highlands: russet grass, gold and crimson trees | coral red `#ff6b57` |
| 5 | `glm.ts` | `pierce` | desert mesa: warm sand, red sandstone, agave | jade `#3dffa2` |
| 6 | `neon.ts` | `burn` | volcanic field: obsidian, ash, magenta lava cracks | hot magenta `#ff4fd8` |
| 7 | `meta.ts` | `execute` | twilight moor: indigo grass, standing stones, glowing mushrooms | royal blue `#5b8cff` |

The board's magic crystals are pure cyan (`#22d3ee`). Keep your main colour clear of it: DeepSeek leans green and
minty, Kimi leans pale blue.

## Fields

| Field | Type | Notes |
| ----- | ---- | ----- |
| `name` | string | Model name. Printed on the nameplate, so keep it as given by the lead. |
| `color` | string | Bright `#rrggbb`. Nameplate dot, selection ring, default shots. |
| `ability` | string | Short evocative attack name, two or three words. |
| `description` | string | One plain sentence: how it fights. |
| `damage` | number | Per shot, before compute. |
| `interval` | number | Seconds between shots. `damage / interval` must be 10. The lead balances later. |
| `effect` | Effect | Fixed by your slot: `splash`, `chain`, `slow`, `pulse`, `gust`, `pierce`, `burn`, `execute`. |
| `biome` | Biome | `ground` and `cliff` ramps (shadow, base, highlight) and one `speck` colour. |
| `drawTower` | function | The stronghold. |
| `drawSatellite` | function | The small upgrade defense. `compute` of them stand around the tower. |
| `drawProp` | function | Scenery. The board scatters about 16 per island and depth-sorts them. |
| `drawShot` | function, optional | Bespoke projectile. Skip it and you get a good default for your effect. |

## Scale and coordinates

The whole map is a 640 x 320 pixel buffer, scaled up by a whole number (2x to 4x) and then fitted to the page. So
1 unit = 1 art pixel, and it lands as a visible square block on screen. Your island's top surface is roughly
140 x 110 px. An enemy is about 11 px, a road is 11 px wide.

Every draw function gets `ctx` already translated: `(0, 0)` is the centre of the footprint on the ground, `+x` is
right, `+y` is down (towards the viewer). Things stand up into negative `y`.

| Function | Stay inside | Footprint |
| -------- | ----------- | --------- |
| `drawTower` | x -18..18, y -52..6 | about 30 x 12 around the origin |
| `drawSatellite` | x -7..7, y -16..3 | about 10 x 5 |
| `drawProp`, `size` 0 | x -8..8, y -26..2 | tall landmark: tree, spire, pylon |
| `drawProp`, `size` 1 | x -6..6, y -10..2 | bush, boulder, stump |
| `drawProp`, `size` 2 | x -4..4, y -4..1 | tuft, pebble, flower |

Projectiles leave the tower from `(0, -34)` and a satellite from `(0, -11)`, so put the emitter (orb, muzzle, coil)
about there. `drawShot` is the exception to the translation rule: it gets untranslated buffer coordinates in the
state object.

## House style

- Hand-pixelled and chunky. Whole pixels only: `px()` and `sprite()` from `src/territory.ts`. No `arc`, no
  gradients, no `shadowBlur`, no strokes, no text: antialiasing turns to mush at this size.
- Light comes from the upper left. Left faces lit, right faces in shadow, tops brightest.
- Outline sprites with `INK` (`#17141f`), never pure black. Three or four tones per material.
- Isometric feel: draw solid volumes with a visible top, a lit face and a shaded face.
- The board draws the drop shadow. Do not paint ground, shadow or background.
- Deterministic: no `Math.random`, no `Date`. Use `s.seed`, `rnd(seed, n)` and `s.time`.
- Small life everywhere: a flag, a pulse, a spark, smoke, a bobbing orb. Keep cycles slow (1 to 4 s).
- `compute` must be visible on the tower: 0 is dormant and dim, 2 is the default, 6 is ablaze.
- `fire` (1 falling to 0 in 0.32 s) is your muzzle flash and recoil. `aimX`, `aimY` point at the target.
- Every shot also triggers one satellite, which fires a lighter copy of the same projectile.
- Leave the context as you found it. The board wraps each call in `save`/`restore`, and a throw is logged once and
  replaced by a plain marker, so a typo will not take the map down but will look bad.

## Minimal example

```ts
import { INK, glow, px, rnd, sprite, type Territory } from '../territory';

const C = '#ffa033';

const TOWER = [
  '....oooo....',
  '...orrrro...',
  '..orRRrrdo..',
  '.orRRrrrddo.',
  'oooooooooooo',
  '.osSSssssdo.',
  '.osSwwssddo.',
  '.osSwwssddo.',
  '.osSSssssdo.',
  '.osSSssssdo.',
  'ooSSSsssddoo',
  'oSSSsssssddo',
  'oooooooooooo',
];

const territory: Territory = {
  name: 'Example',
  color: C,
  ability: 'Kettle Drum',
  description: 'Lobs a shell that bursts on every bug near the target.',
  damage: 14,
  interval: 1.4,
  effect: 'splash',
  biome: {
    ground: ['#2f6b3a', '#4a9a48', '#7cc65a'],
    cliff: ['#3a3340', '#6b5f66', '#a39a8c'],
    speck: '#ffe9a8',
  },
  drawTower(ctx, s) {
    const lit = s.compute > 0;
    sprite(ctx, TOWER, {
      o: INK, r: '#b5432e', R: '#e8744a', d: '#5b5560',
      s: '#8e8790', S: '#c9c2bd', w: lit ? C : '#3a3340',
    }, -6, -13);
    // An orb that bobs, brightens with compute and flares when firing.
    const bob = Math.round(Math.sin(s.time * 2) * 1.5);
    px(ctx, -1, -19 + bob, 3, 3, lit ? '#fff3c4' : '#6b5f66');
    if (lit) glow(ctx, 0, -18 + bob, 3 + s.compute + s.fire * 4, C, 0.5 + s.fire * 0.5);
  },
  drawSatellite(ctx, s) {
    px(ctx, -3, -6, 6, 7, INK);
    px(ctx, -2, -5, 2, 5, '#c9c2bd');
    px(ctx, 0, -5, 2, 5, '#8e8790');
    const flicker = rnd(s.seed, Math.floor(s.time * 8)) > 0.5 ? 1 : 0;
    px(ctx, -1, -9 - flicker, 2, 3 + flicker, C);
    glow(ctx, 0, -8, 3 + s.fire * 4, C, 0.6);
  },
  drawProp(ctx, s) {
    if (s.size === 2) { px(ctx, 0, -2, 1, 2, '#7cc65a'); return; }
    const h = s.size === 0 ? 14 + Math.round(s.seed * 8) : 5;
    px(ctx, -1, -3, 2, 3, '#5a3a2a');
    for (let i = 0; i < h; i++) {
      const w = Math.ceil(((i + 1) / h) * (s.size === 0 ? 6 : 4));
      px(ctx, -w, -3 - h + i, w, 1, '#3f8f45');
      px(ctx, 0, -3 - h + i, w, 1, '#2a6238');
    }
  },
};

export default territory;
```

The example is the floor, not the bar. Aim for a tower somebody would recognise as yours from its silhouette alone.

## Checklist

- [ ] `damage / interval === 10`
- [ ] Tower reads at half size (squint test) and looks different at compute 0, 2 and 6
- [ ] Nothing drawn outside the boxes above
- [ ] No antialiased calls, no `Math.random`
- [ ] `pnpm build` passes
