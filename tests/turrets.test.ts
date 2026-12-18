import test from 'node:test';
import assert from 'node:assert/strict';
import { cap } from '../src/game';
import { models } from '../src/models';
import { turrets, deployment, socket } from '../src/turrets';
import type { TurretState, Turret } from '../src/turrets/types';

test('five pairs add ten separate footprints with staggered construction', () => {
  const anchors = new Set<string>();
  for (let gun = 1; gun < cap; gun++) {
    for (const side of [-1, 1] as const) {
      const [x, y] = socket(gun, side);
      anchors.add([x, y].join(','));
      assert.ok(Math.abs(x) >= 19 && Math.abs(y) >= 11);
      assert.equal(deployment(0, side), 0);
      assert.equal(deployment(1, side), 1);
      assert.equal(deployment(Infinity, side), 1);
    }
  }
  assert.equal(anchors.size, 10);
  assert.ok(deployment(0.5, -1) > deployment(0.5, 1));
});

// Record the pixel primitives, including recoil translations and glow.
function draw(t: Turret, s: TurretState) {
  let x = 0,
    y = 0;
  const stack: [number, number][] = [];
  const pixels: string[] = [];
  const context = {
    fillStyle: '',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    save() {
      stack.push([x, y]);
    },
    restore() {
      [x, y] = stack.pop()!;
    },
    translate(dx: number, dy: number) {
      x += dx;
      y += dy;
    },
    fillRect(left: number, top: number, w: number, h: number) {
      const a = left + x,
        b = top + y;
      if (!(a >= -9 && a + w <= 10 && b >= -21 && b + h <= 4))
        assert.fail(`${t.name} L${s.tier} outside bounds at ${[a, b, w, h]}`);
      pixels.push([a, b, w, h, this.fillStyle, this.globalAlpha].join(','));
    },
  };
  t.draw(context as unknown as CanvasRenderingContext2D, s);
  assert.equal(stack.length, 0);
  return pixels.join('|');
}

test('every model has its own pair and five distinct construction tiers', () => {
  assert.equal(turrets.length, models.length);
  assert.equal(new Set(turrets.map((t) => t.name)).size, 9);
  for (const t of turrets) {
    const stages = new Set<string>();
    for (let tier = 2; tier <= cap; tier++) {
      const pair: string[] = [];
      for (const side of [-1, 1] as const) {
        const s = { tier, side, time: 0.73, build: 1, fire: 0, active: true };
        const full = draw(t, s);
        const label = `${t.name} L${tier} ${side < 0 ? 'left' : 'right'}`;
        assert.ok(full.length > 0, label);
        assert.ok(draw(t, { ...s, build: 0.35 }) !== full, label + ' has no construction change');
        assert.ok(draw(t, { ...s, active: false }) !== full, label + ' has no offline change');
        assert.ok(draw(t, { ...s, fire: 1 }) !== full, label + ' has no firing change');
        for (let n = 0; n < 9; n++) draw(t, { ...s, time: n * 0.43, build: n / 8 });
        pair.push(full);
      }
      assert.ok(pair[0] !== pair[1], `${t.name} L${tier} has identical partners`);
      stages.add(pair.join('/'));
    }
    assert.equal(stages.size, 5, t.name);
  }
});
