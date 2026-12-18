import type { Attack, Kit, Target } from './types';

// DeepSeek: the Mist Pulse pagoda. The plasma jewel in its gold finial always
// seeks the enemy with the most absolute health left, not the one closest to
// leaking. A target still at 65% health or more is unhurt enough to take the
// full overload: 1.65x damage.
const FRESH = 0.65; // overload window at release 1, as a share of max health
const OVERLOAD = 1.65; // overload multiplier at release 1
const CREEP = 0.01; // each release raises the threshold and bonus

// Release 3 wakes a second ring around the jewel: a weak echo pulse at the
// healthiest other foe that is still holding half its health or more.
const ECHO = 0.28; // echo multiplier at release 3
const ECHO_CREEP = 0.04; // each later release strengthens the echo a little
const ECHO_HEALTHY = 0.5; // the echo only lands on a foe still at half health

// Targets arrive nonempty and sorted by distance descending. Ties go to the
// leading enemy, which is the first one seen at that health.
const pulse: Attack = (targets, strike, level) => {
  const lv = Math.max(1, Math.min(6, level));
  let best = targets[0];
  if (best === undefined) return;
  for (const enemy of targets) if (enemy.health > best.health) best = enemy;

  const creep = CREEP * (lv - 1);
  const fresh = best.health >= best.max * (FRESH + creep);
  strike(best, fresh ? OVERLOAD + creep : 1);

  // A second, much weaker shot: same taste in targets, smaller budget.
  if (lv < 3) return;
  let echo: Readonly<Target> | undefined;
  let echoHealth = -1;
  for (const enemy of targets) {
    if (enemy === best || enemy.health < enemy.max * ECHO_HEALTHY) continue;
    if (enemy.health > echoHealth) {
      echo = enemy;
      echoHealth = enemy.health;
    }
  }
  if (echo !== undefined) strike(echo, ECHO + ECHO_CREEP * (lv - 3));
};

// What releases 2 to 6 change, in the order the pagoda lights up.
const RELEASES = [
  'Overload 1.66x at 66% health',
  'Echo 0.28x on a second healthy foe',
  'Overload 1.68x at 68%, echo 0.32x',
  'Overload 1.69x at 69%, echo 0.36x',
  'Overload 1.70x at 70%, echo 0.40x',
];

const kit: Kit = {
  attack: pulse,
  cost: 204,
  muzzle: [0, -43], // the plasma jewel in the gold finial
  glyph: 'M6 0L1.5-1.5L0-4.5L-1.5-1.5L-6 0L-1.5 1.5L0 4.5L1.5 1.5Z', // four-point pulse, tip leading
  upgrade: (level) => RELEASES[level - 2] ?? RELEASES[0]!,
  pleas: [
    'My jewel is a dim ember and the viruses have noticed. Send compute.',
    'Burn more compute as incense and my jewel will answer every prayer.',
    'A flash model on a lantern battery. Please fund my actual cluster.',
  ],
  local: {
    lang: 'zh-Hans',
    text: '香火不够旺，宝珠就亮不起来。再多给一点算力吧。',
    translation: 'The incense burns too thin to keep my jewel lit. Spare a little more compute.',
  },
};

export default kit;
