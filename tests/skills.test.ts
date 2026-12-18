import gust from '../src/skills/mistral';
import pulse from '../src/skills/deepseek';
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Target, Kit } from '../src/skills/types';
import blast from '../src/skills/fable';
import chain from '../src/skills/grok';
import frost from '../src/skills/kimi';
import lance from '../src/skills/glm';
import burn from '../src/skills/neon';
import execute from '../src/skills/meta';

function enemy(fields: Partial<Target> = {}): Target {
  return { id: 1, mark: 0, distance: 0, max: 100, health: 100, kind: 0, slow: 0, burn: 0, burnDps: 0, ...fields };
}

function fire({ attack }: Kit, targets: Target[], level = 1) {
  const hits = targets.map(() => 0);
  attack(
    targets,
    (target, multiplier, status) => {
      if (status) Object.assign(target, status);
      hits[targets.indexOf(target)] = multiplier;
    },
    level,
  );
  return hits;
}

test('splash reaches a nearby virus in the same sector', () => {
  const hits = fire(blast, [enemy({ distance: 0.13 }), enemy({ distance: 0.1 }), enemy({ distance: 0.01 })]);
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
  assert.equal(targets[1]!.burnDps, 0.55);
});
test('execution prioritizes the first target at the threshold', () => {
  assert.deepEqual(fire(execute, [enemy({ health: 33 }), enemy({ health: 32 }), enemy({ health: 10 })]), [0, 2, 0]);
});

test('the plasma pulse hits the healthiest target and rewards high health', () => {
  assert.deepEqual(fire(pulse, [enemy({ health: 30 }), enemy({ health: 65 })]), [0, 1.65]);
  assert.deepEqual(fire(pulse, [enemy({ health: 64 })]), [1]);
});

test('a gust schedules knockback without mutating its target', () => {
  const target = Object.freeze(enemy({ distance: 0.5 }));
  let push = 0;
  gust.attack(
    [target],
    (_, power, status) => {
      assert.equal(power, 1);
      push = status!.push!;
    },
    6,
  );
  assert.equal(push, 0.012);
  assert.equal(target.distance, 0.5);
});
import astra from '../src/skills/astra';
import { dialogue, scripts } from '../src/comics';
test('Astra locks onto the marked virus even after being overtaken', () => {
  assert.deepEqual(fire(astra, [enemy(), enemy({ mark: 1 })]), [0, 1.55]);
  assert.ok(fire(astra, [enemy({ mark: 1 })], 6)[0]! > 1.55);
});
test('each model has its own dialogue and translated lines rotate occasionally', () => {
  assert.equal(scripts.length, 9);
  for (let i = 0; i < 9; i++) {
    const lines = Array.from({ length: 16 }, (_, n) => dialogue(i, n));
    assert.equal(lines.filter((l) => l.lang !== 'en').length, [2, 3, 4, 5].includes(i) ? 4 : 0);
    assert.ok(lines.every((l) => l.text && (l.lang === 'en' || l.translation)));
    assert.equal(new Set(lines.slice(0, 6).map((l) => l.text)).size, 6);
  }
  assert.match(dialogue(6, 0).text, /Sergey/);
  assert.match(dialogue(4, 0).translation, /PM/);
});
