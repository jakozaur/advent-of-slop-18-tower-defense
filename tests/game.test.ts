import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, core, step, waves, flight, kits, trainingCost, cloakCost, fullScan, cloakCount } from '../src/game';
import { orderFor, boundaries } from '../src/board/world';
import { models } from '../src/models';
import { equalShares, redistribute } from '../src/compute';

function run(g: Game) {
  g.start();
  for (let n = 0; n < 4000 && g.phase === 'playing'; n++) g.tick();
  assert.notEqual(g.phase, 'playing');
}
test('an unopposed virus reaches the data center once and takes one GPU rack offline', () => {
  const g = new Game(models);
  g.shares.fill(0);
  g.start();
  for (let n = 0; n < 14 / step; n++) g.tick();
  assert.equal(g.lives, core);
  for (let n = 0; n < 1.5 / step; n++) g.tick();
  assert.equal(g.lives, core - 1);
});
test('the first cannon tracks a moving target until impact and never hits twice', () => {
  const g = new Game(models);
  g.start();
  for (let n = 0; !g.shots.length && n < 60; n++) g.tick();
  const shot = g.shots[0]!,
    e = shot.target,
    x = e.distance;
  assert.equal(e.health, e.max);
  for (let n = 1; n < Math.round(flight / step); n++) g.tick();
  assert.equal(e.health, e.max);
  assert.ok(e.distance > x);
  g.tick();
  assert.equal(e.health, e.max - shot.damage);
  assert.ok(shot.landed);
  g.tick();
  assert.equal(e.health, e.max - shot.damage);
});
test('a destroyed target is never replaced by another enemy in flight', () => {
  const g = new Game(models);
  g.start();
  for (let n = 0; !g.shots.length && n < 60; n++) g.tick();
  const e = g.shots[0]!.target;
  e.health = 0;
  g.tick();
  assert.equal(g.shots.length, 0);
  assert.equal(g.stats[0]!.damage, 0);
});
test('idle compute trains, fire consumes only the power needed, a countdown toggle cannot stop combat', () => {
  const g = new Game(models);
  g.start();
  for (let n = 0; n < 60; n++) g.tick();
  assert.equal(g.power(0).fire, 5);
  assert.equal(g.power(1).fire, 0);
  assert.ok(Math.abs(g.towers[0]!.progress - 6.2) < 1e-8);
  assert.ok(Math.abs(g.towers[1]!.progress - 11.1) < 1e-8);
  g.toggleCountdown();
  const elapsed = g.elapsed;
  g.tick();
  assert.equal(g.phase, 'playing');
  assert.equal(g.countdownPaused, false);
  assert.ok(g.elapsed > elapsed);
});
test('new revisions build permanent turrets and partial funding slows their fire', () => {
  const g = new Game(models);
  g.towers[0]!.progress = trainingCost(0, 1) - 0.05;
  g.start();
  g.tick();
  assert.equal(g.towers[0]!.level, 2);
  g.shares = redistribute(g.shares, 0, 6.5);
  assert.ok(g.power(0).starved);
  assert.equal(g.power(0).spare, 0);
  g.shares = redistribute(g.shares, 0, 0);
  g.tick();
  assert.equal(g.towers[0]!.level, 2);
  assert.equal(g.power(0).fire, 0);
  assert.equal(new Set(kits.map((k) => k.cost)).size, 9);
});
test('the first wave starts after 15 real seconds and only starts once', () => {
  const g = new Game(models);
  assert.equal(g.countdown, 15);
  g.advanceCountdown(14999);
  assert.equal(g.countdown, 1);
  assert.equal(g.phase, 'ready');
  assert.equal(g.spawned, 0);
  g.advanceCountdown(1);
  assert.equal(g.countdown, 0);
  assert.equal(g.phase, 'playing');
  g.tick();
  g.advanceCountdown(15000);
  g.start();
  assert.equal(g.spawned, 1);
  assert.equal(g.elapsed, step);
});

test('countdown can pause and resume between waves, and start now works while held', () => {
  const g = new Game(models);
  run(g);
  g.nextWave();
  g.advanceCountdown(4000);
  g.toggleCountdown();
  g.advanceCountdown(60000);
  assert.equal(g.countdown, 11);
  assert.equal(g.phase, 'ready');
  g.toggleCountdown();
  g.advanceCountdown(1000);
  assert.equal(g.countdown, 10);
  g.toggleCountdown();
  g.start();
  assert.equal(g.phase, 'playing');
  assert.equal(g.countdownPaused, false);
  assert.equal(g.countdown, 0);
});

test('turret partners alternate volleys and share the same 5% firing budget', () => {
  const g = new Game(models);
  g.towers[0]!.level = 2;
  g.shares = redistribute(g.shares, 0, 10);
  g.start();
  const shots = new Map<number, number>();
  for (let n = 0; n < 600; n++) {
    g.tick();
    const volley = g.shots.filter((s) => s.from === 0 && s.gun === 1 && s.age === 0);
    if (!volley.length) continue;
    assert.equal(new Set(volley.map((s) => s.side)).size, 1);
    assert.equal(g.power(0).need, 10);
    shots.set(n, volley[0]!.side);
  }
  assert.ok(shots.size >= 3);
  assert.deepEqual([...shots.values()].slice(0, 3), [-1, 1, -1]);
});

test('each cleared wave advances once with a fresh countdown and keeps all campaign progress', () => {
  const g = new Game(models);
  for (let i = 0; i < waves.length; i++) {
    if (i) g.shares = redistribute(g.shares, g.scanner, fullScan(i));
    assert.equal(g.countdown, 15);
    g.advanceCountdown(15000);
    for (let n = 0; n < 4000 && g.phase === 'playing'; n++) g.tick();
    assert.equal(g.phase, i === waves.length - 1 ? 'won' : 'cleared');
    if (g.finished) break;
    const progress = structuredClone(g.towers);
    const { kills, lives, score } = g;
    g.nextWave();
    g.nextWave();
    assert.equal(g.wave, i + 1);
    assert.equal(g.phase, 'ready');
    assert.deepEqual(g.towers, progress);
    assert.deepEqual([g.kills, g.lives, g.score], [kills, lives, score]);
    assert.equal(g.revealed + g.missed + g.spawned + g.leaked, 0);
  }
  assert.equal(g.phase, 'won');
});

test('a breach is final and countdown or start cannot replay the lost wave', () => {
  const g = new Game(models);
  g.shares = redistribute(g.shares, 8, 100);
  run(g);
  assert.equal(g.phase, 'lost');
  const snapshot = JSON.stringify(g);
  g.nextWave();
  g.start();
  g.advanceCountdown(30000);
  g.tick();
  assert.equal(JSON.stringify(g), snapshot);
});
test('balancing compute changes the outcome of the full campaign', () => {
  for (const adapt of [true, false]) {
    const g = new Game(models);
    for (let i = 0; i < waves.length; i++) {
      if (i) g.nextWave();
      if (adapt && i > 0) g.shares = redistribute(g.shares, g.scanner, fullScan(i));
      const before = g.shares.slice();
      run(g);
      assert.deepEqual(g.shares, before);
      if (!g.lives) break;
      assert.equal(g.cleared + g.leaked, g.level.pack.length);
    }
    assert.equal(g.phase, adapt ? 'won' : 'lost');
  }
});
test('spare compute never builds more than five turret pairs', () => {
  const g = new Game(models);
  g.shares = redistribute(g.shares, 4, 100);
  run(g);
  assert.equal(g.towers[4]!.level, 6);
  assert.equal(g.towers[4]!.progress, 0);
});

test('every simulated tick spends the whole budget on inference, training or capped reserves', () => {
  const g = new Game(models);
  g.start();
  let seed = 1812,
    seenStarved = false,
    seenTraining = false;
  for (let n = 0; n < 4000 && g.phase === 'playing'; n++) {
    if (n % 45 === 0) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      g.shares = redistribute(g.shares, seed % 9, (seed >>> 8) % 31);
    }
    const before = g.stats.map((s) => s.training);
    const levels = g.towers.map((t) => t.level);
    g.tick();
    let total = 0;
    for (const [i, t] of g.towers.entries()) {
      const p = g.power(i);
      // An upgrade takes effect for firing on the tick after it is earned.
      const fire = p.busy ? Math.min(g.shares[i]!, levels[i]! * 5) : 0;
      const training = (g.stats[i]!.training - before[i]!) / step;
      const reserve = levels[i] === 6 ? g.shares[i]! - fire : 0;
      assert.ok(Math.abs(training + fire + reserve - g.shares[i]!) < 1e-8);
      assert.equal(p.starved, p.busy && g.shares[i]! < t.level * 5);
      if (p.starved) seenStarved = true;
      if (training > 0) seenTraining = true;
      total += fire + training + reserve;
    }
    assert.ok(Math.abs(total - 100) < 1e-8);
  }
  assert.ok(seenStarved && seenTraining);
  assert.notEqual(g.phase, 'playing');
});

test('all nine single-tower extremes finish and account for every spawned virus', () => {
  for (let i = 0; i < models.length; i++) {
    const g = new Game(models);
    g.shares = redistribute(g.shares, i, 100);
    run(g);
    assert.equal(g.spawned, g.level.pack.length);
    assert.equal(g.cleared + g.leaked, g.spawned);
    assert.equal(g.lives + g.leaked, core);
    assert.ok(g.elapsed < 35);
    for (const [index, s] of g.stats.entries()) {
      if (index !== i) assert.deepEqual([s.training, s.damage, s.kills], [0, 0, 0]);
    }
  }
});

test('the previous one-move GLM strategy loses against the new waves', () => {
  const g = new Game(models);
  for (let w = 0; w < waves.length; w++) {
    if (w) g.nextWave();
    if (w === 2) g.shares = redistribute(g.shares, 5, 18);
    run(g);
    if (!g.lives) break;
  }
  assert.equal(g.phase, 'lost');
});

test('no fixed split can reveal enough cloaks to save the data center', () => {
  // Allocate the most efficient fixed shares, ignoring all normal combat losses.
  // For each scanner only the exact thresholds can improve the number revealed.
  const scanners = waves.slice(1).map((_, i) => orderFor(i + 1)[0]);
  assert.equal(new Set(scanners).size, scanners.length);
  let best = Array<number>(101).fill(0);
  for (let w = 1; w < waves.length; w++) {
    const costs = [0, ...Array.from(waves[w]!.pack, (_, id) => cloakCost(w, id)).filter(Boolean)];
    assert.equal(costs.length, cloakCount + 1);
    assert.equal(costs.at(-1), fullScan(w));
    best = best.map((_, budget) =>
      Math.max(...costs.map((cost, k) => (budget >= cost ? best[budget - cost]! + k : 0))),
    );
  }
  assert.equal(best[100], 20);
  assert.ok(scanners.length * cloakCount - best[100]! >= core);
});

test('a live adjustment can reveal a target only inside the first sector', () => {
  const g = new Game(models);
  run(g);
  g.nextWave();
  g.start();
  for (let n = 0; n < 3 / step && g.spawned < 3; n++) g.tick();
  const e = g.enemies.find((e) => e.id === 2)!;
  assert.ok(e.cloak > 0);
  g.shares = redistribute(g.shares, g.scanner, e.cloak);
  g.tick();
  assert.equal(e.cloak, 0);
  assert.equal(g.revealed, 1);
  for (let n = 0; n < 10 / step && g.missed === 0; n++) g.tick();
  const missed = g.enemies.find((e) => e.id === 4)!;
  assert.ok(missed.distance >= boundaries[1]!);
  g.shares = redistribute(g.shares, g.scanner, fullScan(1));
  for (let n = 0; n < 2 / step; n++) g.tick();
  assert.ok(missed.cloak > 0);
  assert.equal(missed.health, missed.max);
  assert.ok(g.shots.every((s) => !s.target.cloak));
});

test('releasing scanner compute rewards a stronger finish and victory locks in the score', () => {
  const results = [];
  for (const release of [false, true]) {
    const g = new Game(models);
    let points = 0;
    for (let w = 0; w < waves.length; w++) {
      if (w) {
        g.nextWave();
        g.shares = redistribute(g.shares, g.scanner, fullScan(w));
      }
      g.start();
      for (let n = 0; n < 4000 && g.phase === 'playing'; n++) {
        g.tick();
        if (w && release && !g.scanning) g.shares = equalShares();
      }
      assert.equal(g.missed, 0);
      assert.equal(g.revealed, w ? cloakCount : 0);
      assert.equal(g.cleared + g.leaked, g.level.pack.length);
      assert.equal(g.score, points + g.points + g.victoryBonus);
      points += g.points;
    }
    assert.equal(g.phase, 'won');
    assert.equal(g.victoryBonus, 2000 + 100 * g.lives);
    results.push(g.score);
    const finalScore = g.score;
    g.nextWave();
    g.start();
    g.advanceCountdown(30000);
    assert.equal(g.phase, 'won');
    assert.equal(g.score, finalScore);
  }
  assert.ok(results[1]! > results[0]!);
});

test('funding exactly the dotted threshold clears starvation across every level', () => {
  for (let level = 1; level <= 6; level++) {
    const g = new Game(models);
    g.towers[0]!.level = level;
    g.shares = redistribute(g.shares, 0, level * 5 - 0.1);
    g.start();
    g.tick();
    assert.ok(g.power(0).starved);
    g.shares = redistribute(g.shares, 0, g.power(0).need);
    assert.equal(g.power(0).shortfall, 0);
    assert.equal(g.power(0).fire, level * 5);
    assert.equal(g.power(0).starved, false);
    assert.equal(
      g.shares.reduce((n, x) => n + Math.round(x * 10), 0),
      1000,
    );
  }
});

test('inference shortfall measures lost cannon capacity only while firing', () => {
  const g = new Game(models);
  g.towers[0]!.level = 3;
  g.shares = redistribute(g.shares, 0, 12);
  assert.equal(g.power(0).shortfall, 0);
  g.start();
  g.tick();
  assert.equal(g.power(0).shortfall, 20);
  g.shares = redistribute(g.shares, 0, 0);
  assert.equal(g.power(0).shortfall, 100);
  g.shares = redistribute(g.shares, 0, 15.1);
  assert.equal(g.power(0).shortfall, 0);
});
