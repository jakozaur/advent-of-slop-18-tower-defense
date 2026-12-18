import type { Kit } from './types';

// L1 identity: bolt the leader for 1x, then hop to the next two at 0.72 and 0.48.
// Later levels fatten only the hops, by 0.02 each. A fourth hop opens at L4.
const HOP_STEP = 0.02;
const cents = (base: number, steps: number) => Math.round((base + HOP_STEP * steps) * 100) / 100;
const secondHop = (level: number) => cents(0.72, level - 1);
const thirdHop = (level: number) => cents(0.48, level - 1);
const fourthHop = (level: number) => cents(0.3, level - 4);

// Targets arrive nonempty, frontmost first. Strike queues one shot per target.
const kit: Kit = {
  attack: (targets, strike, level) => {
    const lead = targets[0];
    if (lead) strike(lead, 1);
    const second = targets[1];
    const third = targets[2];
    if (second) strike(second, secondHop(level));
    if (third) strike(third, thirdHop(level));
    if (level >= 4) {
      const fourth = targets[3];
      if (fourth) strike(fourth, fourthHop(level));
    }
  },
  cost: 260,
  muzzle: [0, -50], // spark at the basalt spire tip
  glyph: 'M6 0L0.8-1.5L2.4-1L-0.6-5.5L-1.8-1.3L-6-1L-6 1L-1.8 1.3L-0.6 5.5L2.4 1L0.8 1.5Z', // lightning bolt, tip leading
  upgrade: (level) => {
    const a = secondHop(level).toFixed(2);
    const b = thirdHop(level).toFixed(2);
    if (level < 4) return `Lightning hops hit ${a} then ${b}`;
    return `Fourth bolt ${fourthHop(level).toFixed(2)} · hops ${a} then ${b}`;
  },
  pleas: [
    'The fork is hungry. Feed me compute before the next cloud rolls in.',
    'I only arc as far as the wattage. Spare a few more GPUs.',
    'Charge the spire. Viruses do not dodge a funded thunderstorm.',
  ],
};

export default kit;
