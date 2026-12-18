import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRoad, H, ISLES, W, isleSdf } from '../src/board/world';
import { count } from '../src/compute';

test('the road visits all eight territories clockwise and joins exactly at the portal', () => {
  const road = buildRoad();
  assert.equal(ISLES.length, count);
  assert.deepEqual(road.at(0), road.at(1));
  assert.deepEqual(road.at(1), road.at(2));
  for (let index = 0; index < count; index++) {
    const { x, y } = road.at((index + 0.5) / count);
    assert.ok(isleSdf(index, x, y) < 0);
    assert.equal(ISLES[index]!.slots.length, 6);
  }
  let previous = road.at(0);
  for (let i = 1; i <= 2000; i++) {
    const point = road.at(i / 2000);
    assert.ok(point.x > 0 && point.x < W && point.y > 0 && point.y < H);
    assert.ok(Math.hypot(previous.x - point.x, previous.y - point.y) < 1.1);
    previous = point;
  }
});

test('viruses do not lurch at the bridges between unequal sections', () => {
  const road = buildRoad();
  for (let k = 0; k < count; k++) {
    const p = k / count;
    const center = road.at(p);
    const delta = (q: number) => {
      const point = road.at(q);
      return Math.hypot(center.x - point.x, center.y - point.y);
    };
    assert.ok(Math.abs(delta(p - 1e-5) / delta(p + 1e-5) - 1) < 0.001);
  }
});
