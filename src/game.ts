import { count, equalShares } from './compute';
import { sector, boundaries, orderFor } from './board/world';
import type { Target, Impact, Kit } from './skills/types';
import type { Territory } from './territory';
import fable from './skills/fable';
import grok from './skills/grok';
import kimi from './skills/kimi';
import deepseek from './skills/deepseek';
import mistral from './skills/mistral';
import glm from './skills/glm';
import neon from './skills/neon';
import muse from './skills/meta';
import astra from './skills/astra';

export const kits: Kit[] = [fable, grok, kimi, deepseek, mistral, glm, neon, muse, astra];
export const core = 10,
  step = 1 / 60,
  flight = 0.2,
  cap = 6;
const planningMs = 15_000;
export const kinds = ['Virus', 'Runner', 'Armored'];
export const waves = [
  { pack: '0000000000', health: 1, gap: 1.04 },
  { pack: '01100111011011', health: 1.25, gap: 0.86 },
  { pack: '20200202022002', health: 1.29, gap: 0.94 },
  { pack: '11101110111101111011', health: 1.36, gap: 0.68 },
  { pack: '022102102120211022', health: 1.32, gap: 0.8 },
  { pack: '210101221021102120122', health: 1.42, gap: 0.72 },
];
// Every other arrival from the third onward carries a stronger cloak.
// Stop 1 can reveal it at any time before it leaves that sector.
export const cloakCount = 6;
export const fullScan = (wave: number) => (wave === 0 ? 0 : 22 + 2 * wave);
export function cloakCost(wave: number, id: number) {
  return wave > 0 && id >= 2 && id <= 2 * cloakCount && id % 2 === 0 ? fullScan(wave) - (2 * cloakCount - id) : 0;
}
type Stats = { early: number; damage: number; kills: number; training: number };
function wavePoints(stats: Stats[]) {
  return stats.reduce((sum, s) => sum + s.kills * 100 + s.early * 20, 0);
}
export type Enemy = Target & { cloak: number; hurt: number; pushLeft: number };
type Shot = {
  from: number;
  gun: number;
  side: -1 | 1;
  target: Enemy;
  damage: number;
  status: Impact;
  age: number;
  landed: boolean;
};
type Burst = { progress: number; color: string; age: number; kind: number; id: number };
const empty = (): Stats => ({ early: 0, damage: 0, kills: 0, training: 0 });
const build = () => ({ level: 1, progress: 0 });
const charge = () => Array.from({ length: cap }, (_, n) => 0.64 - ((n * 0.29) % 0.62));
export function trainingCost(i: number, level: number) {
  return (kits[i]!.cost * (level + 1)) / 2;
}

export class Game {
  wave = 0;
  lives = core;
  shares = equalShares();
  phase: 'ready' | 'playing' | 'cleared' | 'lost' | 'won' = 'ready';
  totalKills = Array<number>(count).fill(0);
  totalDamage = Array<number>(count).fill(0);
  stats = Array.from({ length: count }, empty);
  towers = Array.from({ length: count }, build);
  private remainingMs = planningMs;
  countdownPaused = false;
  toggleCountdown() {
    if (this.phase === 'ready') this.countdownPaused = !this.countdownPaused;
  }
  // Partners share a charge and alternate volleys, including all hits of one chain.
  private volleys = Array.from({ length: count }, () => Array<number>(cap).fill(0));
  hasFired(i: number, gun: number, side: -1 | 1) {
    return this.volleys[i]![gun]! >= (side === -1 ? 1 : 2);
  }
  get countdown() {
    return Math.ceil(this.remainingMs / 1000);
  }
  get finished() {
    return this.phase === 'won' || this.phase === 'lost';
  }
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  bursts: Burst[] = [];
  elapsed = 0;
  spawned = 0;
  leaked = 0;
  revealed = 0;
  missed = 0;
  private priorPoints = 0;
  get scanner() {
    return this.order[0]!;
  }
  get scanning() {
    return !this.finished && this.wave > 0 && this.revealed + this.missed < cloakCount;
  }
  get points() {
    return wavePoints(this.stats);
  }
  get victoryBonus() {
    return this.phase === 'won' ? 2000 + this.lives * 100 : 0;
  }
  get score() {
    return this.priorPoints + this.points + this.victoryBonus;
  }
  get scanReady() {
    return this.shares[this.scanner]! >= fullScan(this.wave);
  }
  private charges = Array.from({ length: count }, charge);
  private order = orderFor(0);
  private groups = Array.from({ length: count }, (): Enemy[] => []);
  constructor(readonly models: Territory[]) {}
  get level() {
    return waves[this.wave]!;
  }
  get kills() {
    return this.totalKills.reduce((a, b) => a + b, 0);
  }
  get cleared() {
    return this.stats.reduce((a, b) => a + b.kills, 0);
  }
  get positions() {
    return this.order;
  }
  start() {
    if (this.phase !== 'ready') return;
    this.order = orderFor(this.wave);
    this.countdownPaused = false;
    this.remainingMs = 0;
    this.phase = 'playing';
  }
  // Planning uses visible wall time, independent of the combat speed.
  advanceCountdown(elapsedMs: number) {
    if (this.phase !== 'ready' || this.countdownPaused) return;
    this.remainingMs -= Math.max(0, elapsedMs);
    if (this.remainingMs <= 0) this.start();
  }
  nextWave() {
    if (this.phase !== 'cleared') return;
    this.priorPoints += this.points;
    this.wave++;
    this.order = orderFor(this.wave);
    this.remainingMs = planningMs;
    this.stats = Array.from({ length: count }, empty);
    this.revealed = this.missed = 0;
    this.elapsed = this.spawned = this.leaked = 0;
    this.charges = Array.from({ length: count }, charge);
    this.groups.forEach((g) => (g.length = 0));
    this.enemies = [];
    this.shots = [];
    this.bursts = [];
    this.phase = 'ready';
  }
  // Allocation and HUD share the same definition of an underpowered tower.
  power(i: number) {
    const tower = this.towers[i]!,
      share = this.shares[i]!,
      need = tower.level * 5;
    const busy = !this.finished && this.groups[i]!.length > 0;
    const fire = busy ? Math.min(share, need) : 0;
    const spare = share - fire;
    const cost = trainingCost(i, tower.level);
    return {
      need,
      busy,
      fire,
      spare,
      cost,
      starved: busy && fire < need,
      shortfall: busy ? Math.round((1000 * (need - fire)) / need) / 10 : 0,
      percent: tower.level === cap ? 100 : Math.floor((100 * tower.progress) / cost),
      eta: spare > 0 ? Math.ceil((cost - tower.progress) / spare) : null,
    };
  }
  private hit(e: Enemy, i: number, damage: number) {
    if (e.health <= 0) return;
    const actual = Math.min(damage, e.health);
    e.health -= actual;
    this.stats[i]!.damage += actual;
    this.totalDamage[i]! += actual;
    if (!e.health) {
      if (e.distance < 0.5) this.stats[i]!.early++;
      this.stats[i]!.kills++;
      this.totalKills[i]!++;
      this.bursts.push({ progress: e.distance, color: this.models[i]!.color, age: 0, id: e.id, kind: e.kind });
    }
  }
  private launch(i: number, gun: number, targets: Enemy[]) {
    const model = this.models[i]!,
      level = this.towers[i]!.level;
    const side = this.volleys[i]![gun]!++ % 2 === 0 ? -1 : 1;
    const base = model.damage * (1 + 0.045 * (level - 1));
    kits[i]!.attack(
      targets,
      (candidate, scale, status = {}) => {
        const target = targets.find((t) => t.id === candidate.id);
        if (!target) return;
        const armor = target.kind === 2 && model.effect !== 'pierce' ? 0.74 : 1;
        this.shots.push({
          from: i,
          gun,
          side,
          target,
          damage: base * scale * armor,
          age: 0,
          landed: false,
          status: { ...status, burnDps: (status.burnDps ?? 0) * base },
        });
      },
      level,
    );
  }
  private impact({ from, target: e, damage, status: s }: Shot) {
    if (!e.health) return;
    this.hit(e, from, damage);
    e.hurt = 0.115;
    if (s.slow) e.slow = Math.max(e.slow, s.slow);
    if (s.mark) e.mark = s.mark;
    if (s.burn) {
      e.burn = s.burn;
      e.burnDps = s.burnDps!;
    }
    if (s.push) {
      // A finite knockback allowance prevents a fully funded windmill from stalling a wave.
      const amount = Math.min(s.push, e.pushLeft, Math.max(0, e.distance - boundaries[sector(e.distance)]! - 0.00001));
      e.distance -= amount;
      e.pushLeft -= amount;
    }
  }
  private defend(i: number) {
    const t = this.towers[i]!,
      stats = this.stats[i]!,
      targets = this.groups[i]!;
    const { fire, spare, cost } = this.power(i);
    for (let gun = 0; gun < t.level && gun * 5 < fire; gun++) {
      const rate = Math.min(1, fire / 5 - gun);
      const charges = this.charges[i]!;
      charges[gun]! += (step * rate) / this.models[i]!.interval;
      if (charges[gun]! >= 1) {
        charges[gun]!--;
        this.launch(i, gun, targets);
      }
    }
    if (t.level === cap) return;
    stats.training += spare * step;
    t.progress += spare * step;
    if (t.progress >= cost) {
      t.progress -= cost;
      t.level++;
      if (t.level === cap) t.progress = 0;
    }
  }
  tick() {
    if (this.phase !== 'playing') return;
    this.elapsed += step;
    this.bursts = this.bursts.filter((b) => (b.age += step) < 0.5);
    const { pack, gap, health } = this.level;
    if (this.spawned < pack.length && this.elapsed >= this.spawned * gap) {
      const kind = Number(pack[this.spawned]),
        max = [105, 72, 132][kind]! * health;
      this.enemies.push({
        cloak: cloakCost(this.wave, this.spawned),
        id: this.spawned++,
        kind,
        max,
        health: max,
        distance: 0,
        slow: 0,
        burn: 0,
        burnDps: 0,
        mark: 0,
        hurt: 0,
        pushLeft: 0.06,
      });
    }
    for (const e of this.enemies) {
      if (e.burn > 0) this.hit(e, kits.indexOf(neon), e.burnDps * step);
      if (!e.health) continue;
      const inScanner = e.cloak > 0 && e.distance < boundaries[1]!;
      if (inScanner && this.shares[this.scanner]! >= e.cloak) {
        e.cloak = 0;
        e.hurt = 0.115;
        this.revealed++;
      }
      e.distance += (step / [15, 10.5, 17][e.kind]!) * (e.slow > 0 ? 0.55 : 1);
      if (inScanner && e.cloak && e.distance >= boundaries[1]!) this.missed++;
      e.slow -= step;
      e.burn -= step;
      e.hurt -= step;
      e.mark -= step;
      if (e.distance >= 1) {
        this.lives--;
        this.leaked++;
        this.bursts.push({ progress: 1, age: 0, color: '#ff4962', kind: e.kind, id: e.id });
        e.health = 0;
        if (!this.lives) {
          this.phase = 'lost';
          return;
        }
      }
    }
    // Keep the live reference through turns, slow effects and sector crossings.
    this.shots = this.shots.filter((s) => {
      s.age += step;
      if (s.landed) return s.age < flight + 0.06;
      if (!s.target.health) return false;
      if (s.age + 1e-9 < flight) return true;
      this.impact(s);
      s.landed = true;
      return true;
    });
    this.enemies = this.enemies.filter((e) => e.health > 0).sort((a, b) => b.distance - a.distance);
    for (const group of this.groups) group.length = 0;
    for (const e of this.enemies) if (!e.cloak) this.groups[this.order[sector(e.distance)]!]!.push(e);
    for (let i = 0; i < count; i++) this.defend(i);
    if (this.spawned === pack.length && !this.enemies.length) {
      this.phase = this.wave === waves.length - 1 ? 'won' : 'cleared';
    }
  }
}
