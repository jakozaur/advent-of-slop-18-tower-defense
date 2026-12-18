import test from 'node:test';
import assert from 'node:assert/strict';
import { at, boundaries, finish, orderFor, route, sector, start, stops } from '../src/board/world';

test('one continuous road goes down, up and down to the data center', () => {
  assert.deepEqual(
    stops.map(({ x, y }) => [(x - 174) / 190, (y - 72) / 126]),
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 1],
      [1, 0],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
  );
  assert.equal(route[0], start);
  assert.equal(route.at(-1), finish);
  assert.equal(at(0).x, start.x);
  assert.equal(at(1).x, finish.x);
  assert.equal(at(1).y, finish.y);
  let prev = at(0);
  for (let n = 1; n <= 2000; n++) {
    const pos = at(n / 2000);
    assert.ok(Math.hypot(pos.x - prev.x, pos.y - prev.y) < 1);
    prev = pos;
  }
  for (let i = 0; i < 9; i++) assert.equal(sector((boundaries[i]! + boundaries[i + 1]!) / 2), i);
});
test('every model advances one stop, the last wraps, and the road never moves', () => {
  const snapshot = structuredClone(route);
  assert.deepEqual(orderFor(0), [0, 3, 6, 5, 8, 1, 2, 4, 7]);
  for (let w = 0; w < 9; w++) {
    const before = orderFor(w),
      after = orderFor(w + 1);
    assert.equal(new Set(before).size, 9);
    before.forEach((v, i) => assert.equal(v, after[(i + 1) % 9]));
  }
  assert.deepEqual(route, snapshot);
  assert.deepEqual(orderFor(0), orderFor(9));
});
