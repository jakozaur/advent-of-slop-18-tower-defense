import { createBoard } from '../board';
import { Game } from '../game';
import { models } from '../models';
const canvas = document.querySelector<HTMLCanvasElement>('#board')!;
const board = createBoard(canvas, models);
const game = new Game(models);
const q = new URLSearchParams(location.search);
game.wave = Math.max(0, Math.min(5, Math.floor(Number(q.get('wave'))) || 0));
game.start();
for (const tower of game.towers) tower.level = Math.max(1, Math.min(6, Math.floor(Number(q.get('compute'))) || 2));
const render = (ms: number) => {
  board.draw(
    game,
    q.has('t') ? Number(q.get('t')) : ms / 1000,
    Number(q.get('sel') ?? -1),
    Number(q.get('transition') ?? 1),
  );
  if (!q.has('t')) requestAnimationFrame(render);
};
requestAnimationFrame(render);
