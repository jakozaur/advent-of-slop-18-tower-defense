import type { Kit } from './types';
const kit: Kit = {
  cost: 276,
  muzzle: [0, -43],
  glyph: 'M6 0 L1 2 L0 5 L-2 2 L-6 0 L-2 -2 L0 -5 L1 -2 Z',
  attack(targets, strike, level) {
    const next = targets.find((t) => t.mark > 0) ?? targets[0]!;
    strike(next, next.mark > 0 ? 1.55 + (level - 1) * 0.08 : 1, { mark: 2 });
  },
  upgrade: (level) => `Marked hits deal ${(1.55 + (level - 1) * 0.08).toFixed(2)}× damage`,
  pleas: [
    'Target locked. Budget pending. Please approve my request.',
    'I can see the swarm from orbit. I could really use a laser.',
    'One more GPU and I’ll turn that virus into a shooting star.',
  ],
};
export default kit;
