import { type Ctx, type Territory, px, glow } from '../territory';
import { socket, deployment, turrets } from '../turrets';
import { ring, disc } from './actors';

interface DefenseFrame {
  time: number;
  age: number; // seconds since the latest upgrade, independent of game speed
  level: number;
  share: number;
  selected?: boolean;
  aimX?: number;
  aimY?: number;
  flash?: (gun: number, side: -1 | 1) => number;
  built?: (gun: number, side: -1 | 1) => boolean;
}

// The preview and the game use the same local coordinates and construction sequence.
export function drawDefense(c: Ctx, m: Territory, i: number, s: DefenseFrame) {
  const { level, share, time, age } = s;
  const [x, y] = socket(0, -1);
  c.save();
  c.translate(x, y);
  if (s.selected) ring(c, 0, 0, 21, 9, m.color, 4, time * 3);
  if (!share) c.globalAlpha = 0.48;
  m.drawTower(c, {
    time,
    compute: share ? level : 0,
    selected: !!s.selected,
    fire: s.flash?.(0, -1) ?? 0,
    aimX: s.aimX ?? 0,
    aimY: s.aimY ?? 0,
  });
  c.restore();

  for (let gun = 1; gun < level; gun++) {
    for (const side of [-1, 1] as const) {
      const [sx, sy] = socket(gun, side);
      const active = share > gun * 5;
      const elapsed = gun === level - 1 ? age : Infinity;
      // At triple speed the first volley may beat the end of construction.
      const build = s.built?.(gun, side) ? 1 : deployment(elapsed, side);
      c.save();
      c.translate(sx, sy);
      if (elapsed < 1.65) {
        c.save();
        c.globalAlpha = Math.min(1, (1.65 - elapsed) * 2);
        ring(c, 0, 0, 10 + 3 * build, 4 + 2 * build, m.color);
        glow(c, 0, -6, 14, m.color, 0.32);
        for (let k = 0; k < 6; k++) {
          const u = (elapsed * 1.2 + k * 0.37) % 1;
          px(c, (k % 2 ? 1 : -1) * (8 + u * 4), -2 - 22 * u, 1, 2, k % 2 ? '#fffde3' : m.color);
        }
        c.restore();
      }
      if (build > 0) {
        disc(c, 0, 1, 10 * build, 3 * build, '#071526cf');
        if (!active && elapsed >= 1.65) c.globalAlpha = 0.67;
        turrets[i]!.draw(c, { tier: gun + 1, side, time, build, active, fire: s.flash?.(gun, side) ?? 0 });
      }
      c.restore();
    }
  }
}
