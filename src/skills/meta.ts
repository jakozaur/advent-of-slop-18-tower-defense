import type { Attack } from './types';

// Mercy Loop: finish the foremost wounded virus at double damage, otherwise
// strike the leading virus at normal damage. Targets arrive nonempty and
// sorted by distance descending, so the first wounded match leads the rest.
const attack: Attack = (targets, strike) => {
  if (!targets.length) return;
  const wounded = targets.find((t) => t.health > 0 && t.health <= t.max * 0.32);
  if (wounded) strike(wounded, 2);
  else strike(targets[0]!, 1);
};

export default attack;
