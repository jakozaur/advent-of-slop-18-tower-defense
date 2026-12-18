import type { Attack } from './types';

// GLM: pierce. One shot passes through every enemy in the sector.
// Armored enemies (kind 2) take 1.45x damage, all others take .88x.
// Targets arrive nonempty and sorted by distance descending.
const pierce: Attack = (targets, strike) => {
  for (const enemy of targets) strike(enemy, enemy.kind === 2 ? 1.45 : 0.88);
};

export default pierce;
