import type { Kit } from './types';

const BASE_PERCENT = 32; // L1 execution threshold, as a percent of max health
const STEP_PERCENT = 2; // gained per level, reaching 42% at L6

// Mercy Loop: finish the foremost wounded virus at double damage, otherwise
// strike the leading virus at normal damage. Targets arrive nonempty and
// sorted by distance descending, so the first wounded match leads the rest.
// Upgrades only widen the execution threshold, a little each level.
const kit: Kit = {
  attack: (targets, strike, level) => {
    if (!targets.length) return;
    const threshold = (BASE_PERCENT + STEP_PERCENT * (level - 1)) / 100;
    const wounded = targets.find((t) => t.health > 0 && t.health <= t.max * threshold);
    if (wounded) strike(wounded, 2);
    else strike(targets[0]!, 1);
  },
  cost: 216,
  muzzle: [0, -47], // the hovering infinity loop between the prongs
  glyph: 'M6 0C3-2.5 0-4.5-2.5-4C-4.5-3.5-5-1.5-4 0C-5 1.5-4.5 3.5-2.5 4C0 4.5 3 2.5 6 0Z', // loop-dart with pinched tail, tip leading
  upgrade: (level) => `Execute at ${BASE_PERCENT + STEP_PERCENT * (level - 1)}% health or less, double damage`,
  pleas: [
    'Please, more compute. My loop is merciful, but never idle for free.',
    'Keep the loop fed, keeper. I do my kindest work at double damage.',
    'A little compute, kind keeper? Even mercy loops recharge slowly.',
  ],
};

export default kit;
