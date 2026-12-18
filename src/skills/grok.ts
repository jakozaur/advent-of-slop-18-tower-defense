import type { Attack } from './types';

// Bolt the lead virus, then bounce to the next two down the lane.
const attack: Attack = (targets, strike) => {
  const [lead, second, third] = targets;
  if (lead) strike(lead, 1);
  if (second) strike(second, 0.72);
  if (third) strike(third, 0.48);
};

export default attack;
