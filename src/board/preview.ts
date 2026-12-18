// Art-only preview of the board, served in dev at board.html. Not part of the built page.
// Query: ?t=3.2 freezes time, ?compute=6 forces every upgrade level, ?sel=2 selects an island,
// ?solo=3 zooms on one island, ?calm hides enemies and shots, ?perf logs the mean frame cost.

import { createBoard } from '../board';
import type { BoardFrame } from '../frame';
import { models as territories } from '../models';

const canvas = document.querySelector<HTMLCanvasElement>('#board');
if (canvas === null) throw new Error('Missing #board canvas');
const board = createBoard(canvas, territories);
const q = new URLSearchParams(location.search);
const frozen = q.has('t') ? Number(q.get('t')) : null;
const level = q.has('compute') ? Number(q.get('compute')) : null;
const calm = q.has('calm');
let selected = q.has('sel') ? Number(q.get('sel')) : -1;
const N = territories.length;

if (q.has('solo')) {
  const k = Number(q.get('solo'));
  const col = k < N / 2 ? k : N - 1 - k;
  const row = k < N / 2 ? 0 : 1;
  canvas.style.width = '400vw';
  canvas.style.transformOrigin = '0 0';
  canvas.style.marginLeft = `${-col * 100}vw`;
  canvas.style.marginTop = `${-row * 100}vw`;
}

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  selected = board.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
});

function frame(time: number): BoardFrame {
  const enemies: BoardFrame['enemies'] = [];
  const shots: BoardFrame['shots'] = [];
  const bursts: BoardFrame['bursts'] = [];
  if (!calm) {
    for (let i = 0; i < 26; i++) {
      const kind = i % 5 === 3 ? 2 : i % 3 === 1 ? 1 : 0;
      const speed = kind === 1 ? 0.034 : kind === 2 ? 0.013 : 0.02;
      const travelled = time * speed + i * 0.0731;
      enemies.push({
        id: i, progress: travelled % 1, hp: 0.25 + ((i * 37) % 76) / 100, kind, lap: Math.floor(travelled) % 2 === 0 ? 1 : 2,
      });
    }
    for (let k = 0; k < N; k++) {
      const interval = territories[k]!.interval;
      const age = (time + k * 0.37) % interval;
      const inRange = enemies.filter((e) => Math.floor(e.progress * N) === k);
      const target = inRange[0];
      if (target === undefined) continue;
      if (age < 0.32) shots.push({ from: k, to: target.progress, age, kind: territories[k]!.effect });
      else if (age < 0.82) bursts.push({ progress: target.progress, age: age - 0.32, color: territories[k]!.color });
    }
  }
  return {
    time, selected,
    compute: territories.map((_, k) => level ?? [2, 4, 0, 6, 1, 3, 5, 2][k]!),
    enemies, shots, bursts,
  };
}

if (q.has('perf')) {
  const t0 = performance.now();
  for (let i = 0; i < 120; i++) board.draw(frame(i / 30));
  console.log(`board: ${((performance.now() - t0) / 120).toFixed(2)} ms per frame`);
}

function tick(ms: number): void {
  board.draw(frame(frozen ?? ms / 1000));
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
