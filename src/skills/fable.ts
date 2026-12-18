import type { Kit } from './types';

const RADIUS = 0.085; // L1 splash half-width along the route
const GROWTH = 0.006; // added per level, about 7% of L1
const FALLOFF = 5; // damage lost per unit of distance from the center

// Lob the lantern at the frontmost virus; everything near the landing is caught, weaker toward the edge.
const kit: Kit = {
  attack: (targets, strike, level) => {
    const center = targets[0]!.distance;
    const reach = RADIUS + GROWTH * (level - 1);
    for (const enemy of targets) {
      const radius = Math.abs(enemy.distance - center);
      if (radius <= reach) strike(enemy, 1 - FALLOFF * radius);
    }
  },
  cost: 230,
  muzzle: [0, -34], // the story-lantern in the open crown
  glyph: 'M6 0C3-4-1-5-4-3C-6-1.5-6 1.5-4 3C-1 5 3 4 6 0Z', // ember teardrop, tip leading
  upgrade: (level) => `Lantern splash radius +${7 * (level - 1)}% over launch`,
  pleas: [
    'I have a longer story to tell. It needs a few more GPUs to end well.',
    'Kindly fund my next chapter. The viruses already hate the plot.',
    'More compute, please. I promise to think about it very carefully.',
  ],
};

export default kit;
