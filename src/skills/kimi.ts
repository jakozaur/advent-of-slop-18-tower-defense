import type { Attack } from './types';

// Kimi K3, the patient hunter: it marks the enemy closest to leaking and
// freezes it in place. Enemy kinds (see src/game.ts): 0 Virus, 1 Runner,
// 2 Armored.
const RUNNER = 1;

// Base spec: hit the leading enemy for 1x and slow it for 1.7s.
const SLOW_SECONDS = 1.7;

// Unique edge: Kimi K3 is built for the long chase, so it runs fast movers
// down. A leading Runner takes slightly more damage and stays chilled
// slightly longer.
const RUNNER_DAMAGE = 1.25;
const RUNNER_SLOW_SECONDS = 2.3;

// The caller passes a nonempty target list sorted by distance descending,
// so targets[0] is always the leading enemy.
const attack: Attack = (targets, strike) => {
  const lead = targets[0]!;
  const runner = lead.kind === RUNNER;
  strike(lead, runner ? RUNNER_DAMAGE : 1);
  lead.slow = Math.max(lead.slow, runner ? RUNNER_SLOW_SECONDS : SLOW_SECONDS);
};

export default attack;
