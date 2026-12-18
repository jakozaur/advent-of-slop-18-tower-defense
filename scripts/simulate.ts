// Run actual campaigns in fixed simulation ticks. No special health, aim or speed.
import { Game, step, waves, fullScan } from '../src/game';
import { models } from '../src/models';
import { equalShares, redistribute } from '../src/compute';

const trials = Number(process.argv.slice(2).find((arg) => arg !== '--json') ?? 500);
if (!Number.isSafeInteger(trials) || trials < 1) throw Error('Use a positive whole number of trials');
const modes = ['even', 'fixed', 'reshuffle', 'scan', 'dots', 'release', 'glm'] as const;
type Mode = (typeof modes)[number];
const seed = 181209;
function run(mode: Mode, trial: number) {
  const g = new Game(models);
  let state = seed + trial;
  function random() {
    // Mulberry32 mixes even adjacent trial seeds before the first slider selection.
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function move(i: number, pct: number) {
    g.shares = redistribute(g.shares, i, pct);
  }
  function plan() {
    g.shares = equalShares();
    const first = Math.floor(random() * 9);
    const second = (first + 1 + Math.floor(random() * 8)) % 9;
    move(first, 8 + Math.floor(random() * 13));
    move(second, 8 + Math.floor(random() * 13));
  }
  // Paired trials use identical opening allocations across all sampled policies.
  if (mode !== 'even' && mode !== 'glm') plan();
  const missed: number[] = [];

  for (let w = 0; w < waves.length; w++) {
    if (w > 0) g.nextWave();
    if (w > 0 && mode === 'reshuffle') plan();
    if (mode === 'glm' && w === 2) move(5, 18);
    if (w > 0 && (mode === 'scan' || mode === 'release' || mode === 'dots')) {
      move(g.scanner, fullScan(w));
    }
    g.start();
    let released = false;
    let ticks = 0;
    while (g.phase === 'playing') {
      if (++ticks > 90 / step) throw Error('Wave did not finish in 90s');
      g.tick();
      if (mode === 'dots' && w > 0 && !g.scanning && ticks % Math.round(2 / step) === 0) {
        // Tap one orange marker, prioritizing the largest active shortage.
        let candidate = -1,
          shortage = 0;
        for (const i of g.positions) {
          const p = g.power(i);
          if (p.starved && p.need - p.fire > shortage) {
            candidate = i;
            shortage = p.need - p.fire;
          }
        }
        if (candidate >= 0) move(candidate, g.power(candidate).need);
      }
      if (mode === 'release' && w > 0 && !g.scanning && !released && ticks % Math.round(1 / step) === 0) {
        g.shares = equalShares();
        released = true;
      }
    }
    missed.push(g.leaked);
    if (!g.lives) break;
  }
  return { racks: g.lives, missed, score: g.score };
}

const results = modes.map((mode) => {
  const count = mode === 'even' || mode === 'glm' ? 1 : trials;
  const records = Array.from({ length: count }, (_, i) => run(mode, i));
  const wins = records.filter((r) => r.racks > 0).length;
  const byWave = waves.map((wave, w) => {
    const reached = records.filter((r) => r.missed.length > w);
    const deaths = reached.filter((r) => !r.racks && r.missed.length === w + 1).length;
    const leaks = reached.reduce((sum, r) => sum + r.missed[w]!, 0);
    return {
      wave: w + 1,
      pack: wave.pack.length,
      reached: reached.length,
      deaths,
      leaks,
      average: reached.length ? leaks / reached.length : null,
    };
  });
  const racks = records.map((r) => r.racks).sort((a, b) => a - b);
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  return {
    mode,
    count,
    wins,
    winRate: wins / count,
    meanScore: mean(records.map((r) => r.score)),
    meanRacks: mean(racks),
    medianRacks: (racks[Math.floor((count - 1) / 2)]! + racks[Math.floor(count / 2)]!) / 2,

    byWave,
  };
});
if (process.argv.includes('--json')) console.log(JSON.stringify({ seed, trials, results }, null, 2));
else {
  console.log('Virus Siege II, deterministic campaign simulation. Seed', seed);
  console.table(
    results.map((r) => ({
      strategy: r.mode,
      runs: r.count,
      wins: r.wins,
      cleared: (r.winRate * 100).toFixed(1) + '%',
      racks: r.meanRacks.toFixed(2),
      score: Math.round(r.meanScore),
      defeatsByWave: r.byWave.map((w) => w.deaths).join(' / '),
    })),
  );
  console.log(
    'even = equal split, fixed = two random slider changes, reshuffle = replan each wave, scan = fund the scanner each wave, dots = also tap a starved marker every 2s after scanning, release = also split evenly once scanning ends, glm = even then GLM to 18% at wave 3',
  );
}
