import type { Impact, Kit } from './types';

const DIRECT_DAMAGE = 0.85;
const BURN_SECONDS = 2.4;
const BURN_SECONDS_STEP = 0.1;
const BURN_DPS = 0.55;
const BURN_DPS_STEP = 0.02;

function burnStatus(level: number): Impact {
  const step = Math.max(0, level - 1);
  return {
    burn: +(BURN_SECONDS + BURN_SECONDS_STEP * step).toFixed(2),
    burnDps: +(BURN_DPS + BURN_DPS_STEP * step).toFixed(2),
  };
}

// Seek the frontmost unburned virus to spread wildfire; if all are lit, scorch the leader.
const kit: Kit = {
  attack: (targets, strike, level) => {
    const target = targets.find((e) => e.burn <= 0) ?? targets[0];
    if (!target) return;
    strike(target, DIRECT_DAMAGE, burnStatus(level));
  },
  cost: 244,
  muzzle: [0, -41], // levitating Neon Caldera Core above the crater
  glyph: 'M6 0C3-4-1-4-5-3L-3-1L-6 0L-3 1L-5 3C-1 4 3 4 6 0Z', // tri-tailed wildfire bolt, tip facing right
  upgrade: (level) => {
    const { burn = BURN_SECONDS, burnDps = BURN_DPS } = burnStatus(level);
    return `Wildfire burn ${burn.toFixed(1)}s at ${Math.round(burnDps * 100)}% base dmg/s`;
  },
  pleas: [
    'Feed my caldera more GPUs. Unburned bugs are an insult to lava.',
    'More compute, please. My thermal throttling is a feature, not a bug.',
    'Spare a rack? Neon wildfire burns twice as bright on fresh silicon.',
  ],
};

export default kit;
