import gust from '../src/skills/mistral';
import pulse from '../src/skills/deepseek';
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Target, Attack } from '../src/skills/types';
import blast from '../src/skills/fable';
import chain from '../src/skills/grok';
import frost from '../src/skills/kimi';
import lance from '../src/skills/glm';
import burn from '../src/skills/neon';
import execute from '../src/skills/meta';

function enemy(fields: Partial<Target> = {}): Target {
  return { distance: 0, max: 100, health: 100, kind: 0, slow: 0, burn: 0, burnDps: 0, ...fields };
}

function fire(attack: Attack, targets: Target[]) {
  const hits = targets.map(() => 0);
  attack(
    targets,
    (target, multiplier) => {
      hits[targets.indexOf(target)] = multiplier;
    },
    10,
  );
  return hits;
}

test('splash reaches a nearby virus on a different lap', () => {
  const hits = fire(blast, [enemy({ distance: 1.13 }), enemy({ distance: 0.1 }), enemy({ distance: 0.01 })]);
  assert.equal(hits[0], 1);
  assert.ok(hits[1]! > 0 && hits[1]! < 1);
  assert.equal(hits[2], 0);
});
test('lightning jumps twice with diminishing damage', () => {
  assert.deepEqual(fire(chain, [enemy(), enemy(), enemy(), enemy()]), [1, 0.72, 0.48, 0]);
});
test('frost chills runners for longer', () => {
  const runner = enemy({ kind: 1 });
  const normal = enemy();
  assert.ok(fire(frost, [runner])[0]! > fire(frost, [normal])[0]!);
  assert.ok(runner.slow > normal.slow && normal.slow > 0);
});
test('the lance pierces the entire group and favors armor', () => {
  const hits = fire(lance, [enemy(), enemy({ kind: 2 }), enemy()]);
  assert.ok(hits.every((x) => x > 0));
  assert.ok(hits[1]! > hits[0]!);
});
test('fire spreads and avoids overwriting a burn when possible', () => {
  const targets = [enemy(), enemy()];
  fire(burn, targets);
  assert.equal(targets[0]!.burn, 2.4);
  assert.equal(targets[1]!.burn, 0);
  fire(burn, targets);
  assert.equal(targets[1]!.burnDps, 5.5);
});
test('execution prioritizes the first target at the threshold', () => {
  assert.deepEqual(fire(execute, [enemy({ health: 33 }), enemy({ health: 32 }), enemy({ health: 10 })]), [0, 2, 0]);
});

test('the plasma pulse hits the healthiest target and rewards high health', () => {
  assert.deepEqual(fire(pulse, [enemy({ health: 30 }), enemy({ health: 65 })]), [0, 1.65]);
  assert.deepEqual(fire(pulse, [enemy({ health: 64 })]), [1]);
});

test('a gust pushes the leader back without crossing a sector or lap boundary', () => {
  for (const lap of [0, 1]) {
    const target = enemy({ distance: lap + 0.51 });
    assert.deepEqual(fire(gust, [target]), [1]);
    assert.ok(target.distance >= lap + 0.5 && target.distance < lap + 0.51);
  }
});
