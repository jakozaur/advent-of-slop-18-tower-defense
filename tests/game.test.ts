import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, core, sector, waves } from '../src/game';
import { equalShares, redistribute, percentages } from '../src/compute';
import { models } from '../src/models';

function run(game: Game, index?: number, share = 50) {
  game.shares = index == null ? equalShares() : percentages(redistribute(equalShares(), index, share));
  game.start();
  for (let tick = 0; game.phase === 'playing' && tick < 6000; tick++) game.tick();
  assert.notEqual(game.phase, 'playing');
}

test('each sector has one turn per lap', () => {
  for (let i = 0; i < 16; i++) assert.equal(sector((i + 0.5) / 8), i % 8);
  assert.equal(new Set(models.map((m) => m.effect)).size, 8);
});

test('an undefended virus takes two laps to cost one heart', () => {
  const game = new Game(models);
  game.shares.fill(0);
  game.start();
  for (let i = 0; i < 18 * 60; i++) game.tick();
  assert.equal(game.lives, core);
  assert.equal(game.frame(18, 0).enemies[0]!.lap, 2);
  for (let i = 0; i < 7 * 60; i++) game.tick();
  assert.equal(game.lives, core - 1);
  game.phase = 'paused';
  const state = JSON.stringify(game);
  game.tick();
  assert.equal(JSON.stringify(game), state);
});

test('retry rolls back the loss and keeps a comparison without double-counting kills', () => {
  const game = new Game(models);
  game.wave = 1;
  run(game, 7, 100);
  assert.equal(game.phase, 'lost');
  assert.equal(game.lives, 0);
  game.prepare(true);
  assert.equal(game.lives, core);
  run(game, 1, 35);
  assert.equal(game.phase, 'report');
  assert.equal(game.leaked, 0);
  const snapshot = structuredClone(game.stats);
  game.prepare(true);
  assert.equal(game.kills, 0);
  assert.deepEqual(game.previous, snapshot);
  run(game, 1, 35);
  assert.deepEqual(game.stats, snapshot);
  game.prepare(false);
  assert.equal(game.previous, null);
  assert.equal(game.wave, 2);
  assert.equal(game.kills, waves[1]!.pack.length);
});

test('release bonuses make changing allocations consequential', () => {
  const game = new Game(models);
  game.wave = waves.length - 1;
  run(game);
  const baseline = game.leaked;
  game.prepare(true);
  run(game, 5);
  assert.ok(game.leaked < baseline);
  assert.equal(game.phase, 'won');
});

test('a changing strategy survives the full campaign', () => {
  const game = new Game(models);
  const plan = [undefined, 1, 5, 0, 6, 5];
  for (const [i, allocation] of plan.entries()) {
    if (i) game.prepare(false);
    run(game, allocation);
    assert.ok(game.lives > 0);
    assert.equal(game.cleared + game.leaked, game.level.pack.length);
    assert.equal(
      game.kills + core - game.lives,
      waves.slice(0, i + 1).reduce((sum, w) => sum + w.pack.length, 0),
    );
  }
  assert.equal(game.phase, 'won');
});

test('average compute includes changes during the wave but ignores paused time', () => {
  const game = new Game(models);
  game.start();
  for (let i = 0; i < 60; i++) game.tick();
  game.phase = 'paused';
  game.shares = redistribute(game.shares, 0, 100);
  for (let i = 0; i < 120; i++) game.tick();
  game.phase = 'playing';
  for (let i = 0; i < 60; i++) game.tick();
  assert.ok(Math.abs(game.stats[0]!.shareSeconds / game.elapsed - 56.25) < 1e-6);
  assert.ok(Math.abs(game.stats[1]!.shareSeconds / game.elapsed - 6.25) < 1e-6);
});
