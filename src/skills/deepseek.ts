import type { Attack } from './types';

// DeepSeek: the plasma pulse always seeks the enemy with the most absolute
// health left, not the one closest to leaking. A target still at 65% health
// or more is unhurt enough to take the full overload: 1.65x damage.
const FRESH = 0.65;
const OVERLOAD = 1.65;

// Targets arrive nonempty and sorted by distance descending. Ties go to the
// leading enemy, which is the first one seen at that health.
const pulse: Attack = (targets, strike) => {
  let best = targets[0];
  if (best === undefined) return;
  for (const enemy of targets) if (enemy.health > best.health) best = enemy;
  strike(best, best.health >= best.max * FRESH ? OVERLOAD : 1);
};

export default pulse;
