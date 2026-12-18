import { count, equalShares, strength, tier } from './compute';
import pulse from './skills/deepseek';
import gust from './skills/mistral';
import splash from './skills/fable';
import chain from './skills/grok';
import slow from './skills/kimi';
import pierce from './skills/glm';
import burn from './skills/neon';
import execute from './skills/meta';
import type { Target } from './skills/types';
import type { BoardFrame } from './frame';
import type { Territory } from './territory';

const attacks = { splash, chain, slow, pulse, gust, pierce, burn, execute };

export const core = 10;
export const step = 1 / 60;
export const kinds = ['Virus', 'Runner', 'Armored'];
export const waves = [
  { pack: '0000000000', health: 1.28, gap: 1.04, power: [100, 100, 100, 100, 100, 100, 100, 100] },
  { pack: '01100111011011', health: 1.9, gap: 0.84, power: [85, 140, 125, 115, 90, 80, 95, 90] },
  { pack: '20200202022002', health: 1.67, gap: 0.94, power: [110, 75, 85, 145, 80, 150, 90, 130] },
  { pack: '11101110111101111011', health: 1.73, gap: 0.65, power: [150, 115, 150, 70, 145, 45, 80, 85] },
  { pack: '022102102120211022', health: 1.81, gap: 0.8, power: [75, 125, 80, 135, 80, 95, 175, 95] },
  { pack: '210101221021102120122', health: 1.95, gap: 0.72, power: [80, 85, 110, 95, 140, 135, 95, 155] },
];
export type Stats = { damage: number; kills: number; shareSeconds: number };
type Enemy = Target & { id: number };
const empty = (): Stats => ({ damage: 0, kills: 0, shareSeconds: 0 });
export const sector = (distance: number) => Math.floor(distance * count) % count;

export class Game {
  models: Territory[];
  wave = 0;
  lives = core;
  shares = equalShares();
  phase: 'ready' | 'playing' | 'paused' | 'report' | 'lost' | 'won' = 'ready';
  totalKills = Array<number>(count).fill(0);
  stats = Array.from({ length: count }, empty);
  enemies: Enemy[] = [];
  shots: BoardFrame['shots'] = [];
  bursts: BoardFrame['bursts'] = [];
  elapsed = 0;
  spawned = 0;
  leaked = 0;
  cooldown = Array<number>(count).fill(0);
  previous: Stats[] | null = null;
  burnIndex: number;

  constructor(models: Territory[]) {
    this.models = models;
    this.burnIndex = models.findIndex((m) => m.effect === 'burn');
  }
  get level() {
    return waves[this.wave]!;
  }
  get kills() {
    return this.totalKills.reduce((a, b) => a + b, 0);
  }
  get cleared() {
    return this.stats.reduce((sum, s) => sum + s.kills, 0);
  }
  start() {
    if (this.phase !== 'ready') return;
    this.phase = 'playing';
  }
  prepare(retry: boolean) {
    if (retry) {
      this.previous = this.stats;
      this.lives += this.leaked;
      this.stats.forEach((s, i) => {
        this.totalKills[i]! -= s.kills;
      });
    } else {
      this.previous = null;
      this.wave++;
    }
    this.stats = Array.from({ length: count }, empty);
    this.elapsed = this.spawned = this.leaked = 0;
    this.cooldown.fill(0);
    this.enemies = [];
    this.shots = [];
    this.bursts = [];
    this.phase = 'ready';
  }
  hit(enemy: Target, i: number, damage: number) {
    if (enemy.health <= 0) return;
    const actual = Math.min(damage, enemy.health);
    enemy.health -= actual;
    this.stats[i]!.damage += actual;
    if (enemy.health <= 0) {
      this.stats[i]!.kills++;
      this.totalKills[i]!++;
      this.bursts.push({ progress: enemy.distance % 1, age: 0, color: this.models[i]!.color });
    }
  }
  fire(i: number, targets: Enemy[]) {
    const model = this.models[i]!;
    const n = strength(this.shares[i]!);
    const power = this.level.power[i]! / 100;
    const damage = model.damage * power * (0.7 + 0.15 * n) * Math.min(1, n);
    this.cooldown[i] = this.cooldown[i]! + model.interval / (0.5 + 0.25 * n);
    const effect = model.effect;
    const strike = (e: Target, intensity: number) => {
      this.shots.push({ from: i, to: e.distance % 1, age: 0, kind: effect });
      this.hit(e, i, damage * intensity * (e.kind === 2 && effect !== 'pierce' ? 0.74 : 1));
    };
    attacks[effect](targets, strike, damage);
  }
  tick() {
    if (this.phase !== 'playing') return;
    this.elapsed += step;
    for (let i = 0; i < count; i++) this.stats[i]!.shareSeconds += this.shares[i]! * step;
    this.shots = this.shots.filter((s) => (s.age += step) < 0.32);
    this.bursts = this.bursts.filter((b) => (b.age += step) < 0.5);
    const { pack, gap, health } = this.level;
    if (this.spawned < pack.length && this.elapsed >= this.spawned * gap) {
      const kind = Number(pack[this.spawned]);
      const max = [105, 72, 132][kind]! * health;
      this.enemies.push({ id: this.spawned++, kind, max, health: max, distance: 0, slow: 0, burn: 0, burnDps: 0 });
    }
    for (const e of this.enemies) {
      if (e.burn > 0) this.hit(e, this.burnIndex, e.burnDps * step);
      if (e.health <= 0) continue;
      e.distance += (step / [12, 8.5, 14][e.kind]!) * (e.slow > 0 ? 0.55 : 1);
      e.slow -= step;
      e.burn -= step;
      if (e.distance >= 2) {
        this.lives--;
        this.leaked++;
        this.bursts.push({ progress: 0, age: 0, color: '#ff4962' });
        e.health = 0;
        if (!this.lives) {
          this.phase = 'lost';
          return;
        }
      }
    }
    this.enemies.sort((a, b) => b.distance - a.distance);
    for (let i = 0; i < count; i++) {
      this.cooldown[i] = Math.max(-step, this.cooldown[i]! - step);
      if (!this.shares[i] || this.cooldown[i]! > 0) continue;
      const targets = this.enemies.filter((e) => e.health > 0 && sector(e.distance) === i);
      if (targets.length) this.fire(i, targets);
    }
    this.enemies = this.enemies.filter((e) => e.health > 0);
    if (this.spawned === pack.length && !this.enemies.length) {
      this.phase = this.wave === waves.length - 1 ? 'won' : 'report';
    }
  }
  frame(time: number, selected: number): BoardFrame {
    return {
      time,
      selected,
      compute: this.shares.map(tier),
      shots: this.shots,
      bursts: this.bursts,
      enemies: this.enemies.map((e) => ({
        id: e.id,
        progress: e.distance % 1,
        hp: e.health / e.max,
        kind: e.kind,
        chilled: e.slow > 0,
        burning: e.burn > 0,
        lap: e.distance >= 1 ? 2 : 1,
      })),
    };
  }
}
