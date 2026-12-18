import type { Kit } from './types';

// Kimi K3, the patient hunter: it chills the enemy closest to leaking.
// Enemy kinds (see src/skills/types.ts): 0 Virus, 1 Runner, 2 Armored.
const RUNNER = 1;

// L1 identity: 1x hit on the leader with a 1.7s chill. A leading Runner
// takes 1.25x damage and stays chilled for 2.3s instead.
const SLOW_SECONDS = 1.7;
const RUNNER_DAMAGE = 1.25;
const RUNNER_SLOW_SECONDS = 2.3;

// Built for the long chase: each level adds a pair of turrets, and Kimi's
// runner chill stretches slightly, +0.2s per level above L1.
const RUNNER_SLOW_STEP = 0.2;
const runnerSlow = (level: number) => RUNNER_SLOW_SECONDS + RUNNER_SLOW_STEP * (level - 1);

// Targets arrive nonempty, frontmost first, so targets[0] is the leader.
// The strike queues the shot; the engine applies damage and chill at impact.
const kit: Kit = {
  attack: (targets, strike, level) => {
    const lead = targets[0]!;
    const runner = lead.kind === RUNNER;
    strike(lead, runner ? RUNNER_DAMAGE : 1, {
      slow: runner ? runnerSlow(level) : SLOW_SECONDS,
    });
  },
  cost: 190,
  muzzle: [0, -50], // the frost orb at the spire tip
  glyph: 'M6 0L1 -1.5L0 -5L-1 -1.5L-6 0L-1 1.5L0 5L1 1.5Z', // four-point ice shard
  upgrade: (level) => `Runner chill lasts ${runnerSlow(level).toFixed(1)}s`,
  pleas: [
    'Feed me more compute and I will keep every runner on ice, politely.',
    'My patience is endless, my GPUs are not. A little compute, please?',
    'The chase is long and my orb is patient. Fund it with more compute.',
  ],
  local: {
    lang: 'zh-Hans',
    text: '求求你，多分我一点算力，我会把每个疾跑者都冻在原地。',
    translation: 'Please, spare me a little more compute. I will freeze every runner in place.',
  },
};

export default kit;
