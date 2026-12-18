import { type Territory, glow, px, rnd } from './territory';
import { createActors, drawBurst, drawPortalBack, drawPortalFront, enemyLift, ring, disc } from './board/actors';
import { W, H, stops, route, at, start, finish } from './board/world';
import { island, layer, ocean, road } from './board/terrain';
import { core, flight, kits, fullScan, type Game } from './game';

import { socket, turrets } from './turrets';
import { drawDefense } from './board/defenses';

const glyphs = () => kits.map((k) => new Path2D(k.glyph));
export function createBoard(canvas: HTMLCanvasElement, models: Territory[]) {
  const actors = createActors(),
    glyph = glyphs();
  const water = ocean(),
    tiles = models.map(island),
    lane = road();
  const art = layer(W, H, () => {}),
    c = art.getContext('2d')!;
  const out = canvas.getContext('2d')!;
  let order: number[] = [];
  const translated = (x: number, y: number, paint: () => void) => {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    paint();
    c.restore();
  };
  function dataCenter(time: number, online: number) {
    const light = online < 4 ? '#ff9067' : '#72fce7';
    disc(c, 0, 0, 35, 16, '#071323');
    ring(c, 0, 0, 35, 15, light);
    px(c, -1, -60, 2, 13, '#91b5dc');
    disc(c, 0, -61, 2, 2, light);
    if (online) glow(c, 0, -61, 6, light, 0.6 + 0.4 * Math.sin(time * 5));

    // Two banks of five. Each breach darkens one cabinet, starting at the front right.
    for (let i = 0; i < core; i++) {
      const row = Math.floor(i / 5);
      const x = ((i % 5) - 2) * 13 - 5;
      const y = row * 26 - 49;
      const on = i < online;
      px(c, x - 1, y - 1, 13, 26, '#050e1a');
      px(c, x, y, 11, 23, on ? '#6896b8' : '#384356');
      px(c, x + 1, y - 2, 9, 2, on ? '#bde7f9' : '#546175');
      px(c, x, y, 1, 22, on ? '#90c6df' : '#424d5c');
      px(c, x + 1, y + 1, 9, 21, '#0f1c30');
      for (let slot = 0; slot < 4; slot++) {
        const sy = y + 3 + slot * 5;
        px(c, x + 2, sy, 7, 3, on ? '#234668' : '#202c3b');
        if (on) {
          px(c, x + 2, sy, 4, 2, '#57d8ff');
          const blink = rnd(i * 4 + slot, Math.floor(time * 3)) > 0.24;
          px(c, x + 7, sy, 2, 2, blink ? '#71ffbd' : '#348187');
        }
      }
      if (!on) {
        for (let d = -3; d <= 3; d++) {
          px(c, x + 5 + d, y + 10 + d, 2, 2, '#ff695e');
          px(c, x + 5 - d, y + 10 + d, 2, 2, '#ff695e');
        }
      }
    }
    px(c, -26, 6, 52, 6, '#08101b');
    for (let i = 0; i < core; i++) px(c, -24 + i * 5, 7, 4, 4, i < online ? light : '#314658');
  }
  function draw(game: Game, time: number, selected: number, transition = 1, ages: number[] = []) {
    const scale = Math.min(5, Math.max(2, Math.ceil((canvas.clientWidth * devicePixelRatio) / W)));
    if (canvas.width !== W * scale) {
      canvas.width = W * scale;
      canvas.height = H * scale;
    }
    out.setTransform(scale, 0, 0, scale, 0, 0);
    out.imageSmoothingEnabled = false;
    order = game.positions;
    const u = transition * transition * (3 - 2 * transition),
      lift = Math.sin(Math.PI * u);
    // Nine islands travel together. The final tower rises over the board to
    // return to the entrance. The road is a separate, immobile layer.
    const moving = order
      .map((i, n) => {
        const a = stops[(n + 8) % 9]!,
          b = stops[n]!;
        const x = a.x + (b.x - a.x) * u,
          y = a.y + (b.y - a.y) * u - lift * (n === 0 ? 122 : 9);
        return { i, n, x: Math.round(x), y: Math.round(y), scale: 1 - lift * (n === 0 ? 0.34 : 0.17) };
      })
      .sort((a, b) => (a.n === 0 ? 1 : b.n === 0 ? -1 : a.y - b.y));
    c.drawImage(water, 0, 0);
    for (let j = 0; j < 175; j++) {
      const x = rnd(j, 1) * W,
        y = rnd(j, 23) * H;
      const f = Math.sin(2 * time + j);
      if (f > 0.2) px(c, x + f * 2, y, 2 + 2 * f, 1, '#5892ab');
    }
    for (const p of moving) {
      translated(p.x, p.y, () => {
        c.scale(p.scale, p.scale);
        if (lift > 0.1 && p.n === 0) {
          c.shadowColor = '#080a15';
          c.shadowBlur = 10;
          c.shadowOffsetY = 9;
        }
        c.drawImage(tiles[p.i]!(game.towers[p.i]!.level), -90, -65);
      });
    }
    c.drawImage(lane, 0, 0);
    for (let j = 1; j < route.length; j++) {
      const a = route[j - 1]!,
        b = route[j]!,
        angle = Math.atan2(b.y - a.y, b.x - a.x);
      translated((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, () => {
        c.rotate(angle);
        c.fillStyle = '#feffd2';
        c.strokeStyle = '#123046';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-7, -6);
        c.lineTo(5, 0);
        c.lineTo(-7, 6);
        c.lineTo(-4, 0);
        c.closePath();
        c.stroke();
        c.fill();
      });
    }
    translated(start.x, start.y, () => {
      c.scale(1.7, 1.7);
      drawPortalBack(c, time);
      drawPortalFront(c, time);
    });
    if (game.scanning && transition === 1) {
      // Draw the edge of stop 1. A cloaked virus can still be rescued above this line.
      const color = game.scanReady ? '#70ffcc' : '#ffd064';
      const x = stops[0]!.x,
        y = (stops[0]!.y + stops[1]!.y) / 2;
      px(c, x - 13, y - 2, 27, 5, '#102038');
      px(c, x - 13, y, 27, 1, color);
      for (const d of [-1, 1]) px(c, x + d * 13 - 1, y - 4, 3, 9, color);
      glow(c, x, y, 10, color, 0.38 + 0.1 * Math.sin(time * 5));
    }
    translated(finish.x, finish.y, () => dataCenter(time, game.lives));
    for (const p of moving) {
      const { i, x, y } = p,
        tower = game.towers[i]!,
        m = models[i]!,
        share = game.shares[i]!;
      translated(x, y, () => {
        c.scale(p.scale, p.scale);
        const shot = game.shots.find((s) => s.from === i);
        const target = shot ? at(shot.target.distance) : null;
        const [sx, sy] = socket(0, -1);
        drawDefense(c, m, i, {
          time,
          level: tower.level,
          age: ages[i] ?? Infinity,
          share,
          selected: i === selected,
          aimX: target ? target.x - x - sx : 0,
          aimY: target ? target.y - y - sy : 0,
          built: (gun, side) => game.hasFired(i, gun, side),
          flash: (gun, side) => {
            const flash = game.shots.find((s) => s.from === i && s.gun === gun && (!gun || s.side === side));
            return flash ? Math.max(0, 1 - flash.age / flight) : 0;
          },
        });
      });
    }
    function tag(x: number, y: number, label: string, color: string, highlight = false, limit = 93) {
      out.save();
      const phone = canvas.clientWidth < 590;
      out.font = `${phone ? 23 : 18}px "Jersey 10",monospace`;
      const w = Math.min(limit, out.measureText(label).width + 12),
        h = phone ? 23 : 19;
      out.fillStyle = '#091529f5';
      out.strokeStyle = highlight ? color : '#456183';
      out.lineWidth = highlight ? 2 : 1;
      out.beginPath();
      out.roundRect(x - w / 2, y - h / 2, w, h, 4);
      out.fill();
      out.stroke();
      out.fillStyle = color;
      out.textAlign = 'center';
      out.textBaseline = 'middle';
      out.fillText(label, x, y + 0.5, w - 7);
      out.restore();
    }
    const center = (d: number, kind: number, id: number) => {
      const point = at(d);
      return { x: point.x, y: point.y - enemyLift(kind, id, time) };
    };
    for (const e of game.enemies) {
      if (!e.health) continue;
      const { x, y, dx, dy } = at(e.distance);
      disc(c, x, y, 6, 2, '#021126aa');
      const cy = y - enemyLift(e.kind, e.id, time);
      c.save();
      c.translate(x, cy);
      c.scale(1.3, 1.3);
      c.translate(-x, -cy);
      if (e.cloak) c.globalAlpha = 0.52;
      actors.enemy(c, e.kind, x, y, {
        dx,
        dy,
        time,
        id: e.id,
        hp: e.health / e.max,
        hurt: e.hurt / 0.115,
        burning: e.burn > 0,
        chilled: e.slow > 0,
      });
      c.restore();
      if (e.cloak) {
        ring(c, x, cy, 11, 11, '#ffb3ff', 4, time * 6);
        px(c, x - 4, cy - 2, 9, 7, '#250d32');
        px(c, x - 3, cy - 1, 7, 5, '#ffb3ff');
        px(c, x - 2, cy - 5, 5, 4, '#ffb3ff');
        px(c, x - 1, cy - 4, 3, 3, '#250d32');
        px(c, x, cy, 1, 3, '#561c78');
      }
      if (e.mark > 0) ring(c, x, cy, 9, 9, '#ddb4ff', 3, time);
    }
    for (const s of game.shots) {
      const t = s.target;
      if (!t.health && !s.landed) continue;
      const i = s.from,
        origin = stops[order.indexOf(i)]!,
        [sx, sy] = socket(s.gun, s.side),
        muzzle = s.gun ? turrets[i]!.muzzle : kits[i]!.muzzle,
        m = models[i]!;
      const x0 = origin.x + sx + muzzle[0];
      const y0 = origin.y + sy + muzzle[1];
      const end = center(t.distance, t.kind, t.id),
        dx = end.x - x0,
        dy = end.y - y0;
      const f = Math.min(1, s.age / flight),
        arc = m.effect === 'splash' ? 24 : m.effect === 'burn' ? 12 : 0;
      const x = x0 + dx * f,
        y = y0 + dy * f - 4 * arc * f * (1 - f);
      c.save();
      c.beginPath();
      c.moveTo(x0, y0);
      if (m.effect === 'chain') {
        for (let j = 1; j <= 6; j++)
          c.lineTo(
            x0 + ((x - x0) * j) / 7 + (rnd(j, t.id) - 0.5) * 7,
            y0 + ((y - y0) * j) / 7 + (rnd(j + 3, t.id) - 0.5) * 6,
          );
        c.lineTo(x, y);
      } else c.quadraticCurveTo(x0 + dx * f * 0.5, y0 + (dy - 4 * arc) * f * 0.5, x, y);
      c.globalAlpha = 0.55;
      c.lineWidth = 3;
      c.strokeStyle = m.color;
      c.stroke();
      c.globalAlpha = 0.95;
      c.lineWidth = 1;
      c.strokeStyle = '#fff5de';
      c.stroke();
      glow(c, x, y, 5, m.color, 0.75);
      c.translate(x, y);
      c.rotate(Math.atan2(dy - 4 * arc * (1 - 2 * f), dx));
      c.fillStyle = m.color;
      c.fill(glyph[i]!);
      c.stroke(glyph[i]!);
      c.restore();
      if (s.landed) {
        ring(c, x, y, 7, 7, m.color);
        disc(c, x, y, 2, 2, '#fffada');
      }
    }
    for (const b of game.bursts) {
      const point = center(b.progress, b.kind, b.id);
      drawBurst(c, point.x, point.y + 4, b.age, b.color, b.id);
    }
    out.drawImage(art, 0, 0);
    for (const { i, x, y } of moving) {
      const m = models[i]!,
        t = game.towers[i]!;
      const fresh = (ages[i] ?? Infinity) < 1.65;
      const label = fresh ? `${m.name} L${t.level - 1} → L${t.level}` : `${m.name} · L${t.level}`;
      tag(x + 49, y - 46, label, fresh ? '#ffeb91' : m.color, fresh || i === selected, fresh ? 106 : 93);
    }
    // Road markers are stationary even while the islands change places.
    stops.forEach(({ x, y }, i) => {
      out.fillStyle = '#08192b';
      out.strokeStyle = '#6beac9';
      out.lineWidth = 1.5;
      out.beginPath();
      out.arc(x + 20, y + 46, 9, 0, Math.PI * 2);
      out.fill();
      out.stroke();
      out.fillStyle = '#e7fff5';
      out.textAlign = 'center';
      out.textBaseline = 'middle';
      out.font = '16px "Jersey 10",monospace';
      out.fillText(String(i + 1), x + 20, y + 46);
    });
    tag(start.x, start.y + 25, 'START', '#ef9dff', false, 64);
    if (game.scanning && transition === 1)
      tag(49, 80, `SCAN ${fullScan(game.wave)}%`, game.scanReady ? '#70ffcc' : '#ffd064', true, 82);
    tag(finish.x, finish.y + 29, 'DATA CENTER', '#84fbd1', false, 76);
  }
  function hit(x: number, y: number) {
    return order[stops.findIndex((p) => Math.abs(p.x - x * W) < 91 && Math.abs(p.y - y * H) < 61)] ?? -1;
  }
  return { draw, hit };
}
