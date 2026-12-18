import type { Attack } from './types';

const blast: Attack = (targets, strike) => {
  const center = targets[0]!.distance % 1;
  for (const enemy of targets) {
    const radius = Math.abs((enemy.distance % 1) - center);
    if (radius <= 0.085) strike(enemy, 1 - 5 * radius);
  }
};
export default blast;
