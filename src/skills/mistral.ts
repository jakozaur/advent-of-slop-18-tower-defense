import type { Attack } from './types';

const PUSHBACK = 0.018;
const SECTOR_EPSILON = 0.00001;

const attack: Attack = (targets, strike) => {
  const lead = targets[0];
  if (!lead) return;
  const sectorStart = Math.floor(lead.distance * 8) / 8;
  strike(lead, 1);
  lead.distance = Math.max(sectorStart + SECTOR_EPSILON, lead.distance - PUSHBACK);
};

export default attack;
