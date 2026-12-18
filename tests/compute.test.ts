import test from 'node:test';
import assert from 'node:assert/strict';
import { equalShares, redistribute, percentages, tier } from '../src/compute';

test('one slider takes from all seven others proportionally', () => {
  const base = [20, 10, 15, 20, 15, 10, 5, 5];
  const shares = redistribute(base, 0, 60);
  assert.deepEqual(shares, [60, 5, 7.5, 10, 7.5, 5, 2.5, 2.5]);
  assert.deepEqual(redistribute(shares, 0, 20), base);
  assert.deepEqual(percentages(redistribute(equalShares(), 2, 30)), [10, 10, 30, 10, 10, 10, 10, 10]);
});

test('dragging all the way to 100 and back leaves no trapped compute', () => {
  const only = redistribute(equalShares(), 4, 100);
  assert.deepEqual(only, [0, 0, 0, 0, 100, 0, 0, 0]);
  assert.deepEqual(redistribute(only, 4, 30), [10, 10, 10, 10, 30, 10, 10, 10]);
  assert.deepEqual(redistribute(only, 3, 50), [0, 0, 0, 50, 50, 0, 0, 0]);
});

test('every slider value and every display update conserve the whole budget', () => {
  let shares = equalShares();
  for (let n = 0; n < 16080; n++) {
    const i = n % 8;
    const target = ((n * 31) % 201) / 2;
    shares = percentages(redistribute(shares, i, target));
    assert.equal(shares[i], target);
    assert.equal(
      shares.reduce((a, b) => a + b),
      100,
    );
    for (const v of shares) {
      assert.ok(v >= 0 && v <= 100);
      assert.ok(tier(v) >= 0 && tier(v) <= 6);
      assert.equal(tier(v) === 0, v === 0);
    }
  }
});

test('wave averages still sum to 100% after rounding to tenths', () => {
  const values = percentages([10.06, 10.06, 9.86, 9.86, 9.86, 9.86, 9.86, 30.58], 10);
  assert.equal(
    values.reduce((sum, n) => sum + Math.round(n * 10), 0),
    1000,
  );
});

test('raising Grok after setting Fable to 5% never returns compute to Fable or any other tower', () => {
  const start = redistribute(equalShares(), 0, 5);
  let before = redistribute(start, 1, 0);
  for (let target = 0.5; target <= 100; target += 0.5) {
    const after = redistribute(start, 1, target);
    assert.equal(after[1], target);
    after.forEach((value, i) => {
      if (i !== 1) assert.ok(value <= before[i]!, 'reversal at ' + target);
    });
    before = after;
  }
});
