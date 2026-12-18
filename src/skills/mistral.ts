import type { Kit } from './types';

const PUSHBACK = [0.008, 0.0088, 0.0096, 0.0104, 0.0112, 0.012] as const;

const kit: Kit = {
  attack: (targets, strike, level) => {
    const lead = targets[0];
    if (!lead) return;
    strike(lead, 1, { push: PUSHBACK[level - 1]! });
  },
  cost: 170,
  muzzle: [0, -33],
  glyph: 'M6 0C2-1 1-5-3-4C-6-3-5 0-3 0C-5 0-6 3-3 4C1 5 2 1 6 0Z',
  upgrade: (level) => `Gale pushback rises to ${PUSHBACK[level - 1]!}`,
  pleas: [
    'More compute, please. My next gust is still in the forecast.',
    'Spare a few GPUs. This mistral refuses to blow on vibes alone.',
    'My sails are full, but my processors are empty. Compute, please.',
  ],
  local: {
    lang: 'fr',
    text: "Encore du calcul, s'il vous plaît. Mon vent tourne à vide.",
    translation: 'More compute, please. My wind is running idle.',
  },
};

export default kit;
