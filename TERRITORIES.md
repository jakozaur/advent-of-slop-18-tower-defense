# Territories

Nine islands move along one fixed road. In wave one the route visits Fable, DeepSeek, Neon, GLM, Astra, Grok,
Kimi, Mistral and Muse. The last island moves to the start as the others advance one stop. A model's index
in `src/models.ts` stays the same throughout. Use `orderFor` in `src/board/world.ts` for its current position.

## Art

`src/territories/<model>.ts` exports a `Territory` from `src/territory.ts`. See `src/territories/fable.ts` for an
example. The module supplies a name, ability, description, color, effect, damage, firing interval and biome.
The ground and cliff palettes each contain shadow, base and highlight. Use a contrasting speck color.

The board paints the water, terrain, route, labels, actors and shots on a 728 × 396 canvas. Draw relative to
the footprint at (0, 0), in whole pixels, with an upper-left light and an `INK` outline. Use `px`, `sprite`,
`glow` and seeded `rnd` from the shared helpers. The board owns the animation clock.

| Callback | Horizontal range | Vertical range |
| --- | --- | --- |
| `drawTower` | -18 to 18 | -52 to 6 |
| Turret `draw` | -9 to 9 | -21 to 3 |
| `drawProp`, tall | -7 to 7 | -25 to 0 |
| `drawProp`, medium | -5 to 5 | -9 to 0 |
| `drawProp`, small | -3 to 3 | -4 to 0 |

Tower state `compute` is the visible build level from 1 to 6, or 0 when offline. Aim and fire reflect the shot.
Each level from 2 to 6 permanently adds two turrets. Each model implements `src/turrets/<model>.ts` using
the [turret contract](./src/turrets/types.ts). Both sides share a firing charge. One volley uses the same side
for all its hits, then the opposite turret fires next. The board uses each design's muzzle for the shot origin.
The newest pair deploys over one second with a 130 ms stagger. A turret that fires early finishes assembling
at once. Previous pairs retain their original tier. Unfunded pairs dim in place.

With `pnpm dev` running, open `board.html?wave=1&compute=4&sel=2&transition=0.5&t=3` to inspect a frozen frame.
Wave and selection are zero-based. Omit `t` to animate. Transition runs from 0 to 1.

## Combat and dialogue

Each `src/skills/<model>.ts` exports a `Kit` as defined in `src/skills/types.ts`. The simulation gives the kit
a nonempty list of live targets in its sector, frontmost first. Call `strike` once per intended target with a
multiplier and optional status. Keep the inputs read-only. The engine tracks each target by ID and applies damage
and status at impact after 0.2 game seconds. Destroyed targets cancel pending shots. Set the muzzle relative to
the tower's footprint and draw a closed SVG path in the -6 to 6 box with the tip facing right.

The training cost is for level 2. Subsequent costs grow by half the original amount. Report the specific change
for each level through `upgrade`. Each level also adds two turrets and 4.5% of base damage.

The kit supplies three short English pleas. The matching `src/comics/<model>.ts` supplies six additional ones.
Mistral also supplies French lines. DeepSeek, Kimi and GLM supply Mandarin lines. Every localized line includes an
English translation. The strip cycles through these locally every seven seconds while the player plans a wave.
