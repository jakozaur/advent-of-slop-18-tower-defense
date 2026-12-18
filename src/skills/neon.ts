import type { Attack } from './types';

const neon: Attack = (targets, strike, damage) => {
  const target = targets.find((e) => e.burn <= 0) ?? targets[0];
  if (!target) return;
  target.burn = 2.4;
  target.burnDps = damage * 0.55;
  strike(target, 0.85);
};

export default neon;
