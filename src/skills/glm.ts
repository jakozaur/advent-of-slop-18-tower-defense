import type { Kit } from './types';

// GLM 5.3, the Mesa Rail Citadel: one jade bolt rides the rail and passes
// through every enemy in the sector. Armored viruses (kind 2) crack widest,
// and that edge over their shells widens a little with each release.
const ARMORED = 2;
const ARMORED_BASE = 1.45; // L1 multiplier against armored shells
const ARMORED_STEP = 0.06; // added per level above 1, 1.75x at L6
const SOFT = 0.88; // every other virus, unchanged at all releases

const armoredAt = (level: number): number => ARMORED_BASE + ARMORED_STEP * (level - 1);

const kit: Kit = {
  attack: (targets, strike, level) => {
    const armored = armoredAt(level);
    for (const enemy of targets) strike(enemy, enemy.kind === ARMORED ? armored : SOFT);
  },
  cost: 290,
  muzzle: [0, -41], // the floating jade crystal that charges the lance
  glyph: 'M6 0L2-2H-3L-6 0L-3 2H2Z', // jade rail bolt, tip leading
  upgrade: (level) => `Armored pierce ${armoredAt(level).toFixed(2)}x, others stay 0.88x`,
  pleas: [
    'Every virus in the lane, one bolt. More compute, fewer survivors.',
    'The jade hums when compute flows. Lately it hums a sad little tune.',
    'Armored shells crack widest for me. Crack open some training units.',
  ],
  local: {
    lang: 'zh-Hans',
    text: '请再拨些算力，玉矛定为你贯穿整条车道。',
    translation: 'Please grant more compute. The jade lance will pierce the whole lane for you.',
  },
};

export default kit;
