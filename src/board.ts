// The game board: a 640 x 320 pixel-art diorama drawn on a canvas and scaled up by a whole number.
// Terrain is baked once (board/terrain.ts); every frame adds the sea shimmer, depth-sorted sprites, projectiles and,
// at full resolution on top, the nameplates.

import type { BoardFrame } from './frame';
import { INK, mix, px, rnd, type Ctx, type ShotState, type Territory } from './territory';
import {
  createActors, disc, drawBurst, drawCrystal, drawDefaultShot, drawGulls, drawPortalBack, drawPortalFront, ring,
} from './board/actors';
import { SEA_STACKS, bakeTerrain } from './board/terrain';
import { H, ISLES, ISLE_HX, ISLE_HY, KNOLL, KNOLL_RX, KNOLL_RY, LAND, W, buildRoad, isleSdf, type Pt } from './board/world';

export interface Board {
  draw(frame: BoardFrame): void;
  /** x, y in 0..1 across the canvas. Returns the territory index there, or -1. */
  hit(x: number, y: number): number;
}

const N = ISLES.length;
const ROW = N / 2;
const SHOT_LIFE = 0.32;
/** Where projectiles leave a tower and a satellite, relative to their anchors. */
const TOWER_MUZZLE = -34;
const SAT_MUZZLE = -11;

interface Prop extends Pt {
  size: 0 | 1 | 2;
  seed: number;
}

interface Gem extends Pt {
  big: boolean;
  seed: number;
  sea: boolean;
}

interface Item {
  y: number;
  draw: () => void;
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createBoard(canvas: HTMLCanvasElement, territories: Territory[]): Board {
  if (territories.length !== N) throw new Error(`createBoard: expected ${N} territories, got ${territories.length}`);
  const main = canvas.getContext('2d');
  if (main === null) throw new Error('createBoard: canvas has no 2d context');
  const out: CanvasRenderingContext2D = main;

  const road = buildRoad();
  const terrain = bakeTerrain(territories, road);
  const actors = createActors();

  const buffer = document.createElement('canvas');
  buffer.width = W;
  buffer.height = H;
  const g: Ctx = buffer.getContext('2d')!;
  const shadeCanvas = document.createElement('canvas');
  shadeCanvas.width = W;
  shadeCanvas.height = H;
  const shade: Ctx = shadeCanvas.getContext('2d')!;

  // --- Placement -------------------------------------------------------------------------------------------------
  const portal = road.at(0);
  const taken: (Pt & { r: number })[][] = ISLES.map(() => []);
  taken[0]!.push({ x: portal.x, y: portal.y, r: 13 });

  const hidesRoad = (x: number, y: number, tall: number, half: number): boolean => {
    for (let u = 3; u <= tall; u += 3) {
      for (const ox of [-half, 0, half]) if (terrain.roadAt(x + ox, y - u) < 1.15) return true;
    }
    return false;
  };

  function settle(k: number, want: Pt, radius: number): Pt | null {
    const t = ISLES[k]!.tower;
    let best: Pt | null = null;
    let bestD = Infinity;
    // Search the whole island, nearest first in effect: a crowded island still seats every satellite.
    for (let dy = -2 * ISLE_HY; dy <= 2 * ISLE_HY; dy++) {
      for (let dx = -2 * ISLE_HX; dx <= 2 * ISLE_HX; dx++) {
        const d = dx * dx + dy * dy * 2.5;
        if (d >= bestD) continue;
        const x = want.x + dx;
        const y = want.y + dy;
        if (isleSdf(k, x, y) > -5 || !terrain.free(x, y, radius)) continue;
        if (Math.abs(x - t.x) < 21 && y < t.y + 3 && y > t.y - 48) continue;
        if (hidesRoad(x, y, 12, 4)) continue;
        if (taken[k]!.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.5) < radius + p.r)) continue;
        best = { x, y };
        bestD = d;
      }
    }
    return best;
  }

  const slots: Pt[][] = [];
  const gems: Gem[] = [];
  const props: (Prop & { k: number })[] = [];
  for (let k = 0; k < N; k++) {
    const isle = ISLES[k]!;
    const mine: Pt[] = [];
    for (const want of isle.slots) {
      const p = settle(k, want, 6);
      if (p === null) {
        console.error(`board: no free ground for a satellite near ${want.x},${want.y} on island ${k}`);
        continue;
      }
      mine.push(p);
      taken[k]!.push({ ...p, r: 6 });
    }
    slots.push(mine);
    const gem = settle(k, isle.crystal, 7);
    if (gem !== null) {
      gems.push({ ...gem, big: true, seed: rnd(k, 3), sea: false });
      taken[k]!.push({ ...gem, r: 7 });
    }

    const rand = mulberry(9000 + k * 131);
    const plan: [size: 0 | 1 | 2, count: number][] = [[0, 11], [1, 5], [2, 11]];
    for (const [size, count] of plan) {
      let placed = 0;
      for (let tries = 0; tries < 900 && placed < count; tries++) {
        const x = Math.round(isle.cx + (rand() * 2 - 1) * ISLE_HX);
        const y = Math.round(isle.cy + (rand() * 2 - 1) * ISLE_HY);
        const seed = rand();
        if (isleSdf(k, x, y) > (size === 2 ? -3 : -6) || !terrain.free(x, y, size === 2 ? 3 : 5)) continue;
        // Keep the knoll and the ground in front of it open; nothing hides directly behind the tower either.
        const tx = Math.abs(x - isle.tower.x);
        if (tx < 24 && y > isle.tower.y - 13 && y < isle.tower.y + 26) continue;
        if (tx < 13 && y > isle.tower.y - 44 && y <= isle.tower.y - 13) continue;
        if (size < 2 && hidesRoad(x, y, size === 0 ? 27 : 10, 5)) continue;
        if (size === 0 && y - LAND - 27 < 22) continue;
        const r = size === 0 ? 5 : size === 1 ? 5 : 2;
        if (taken[k]!.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.6) < r + p.r)) continue;
        props.push({ k, x, y, size, seed });
        taken[k]!.push({ x, y, r });
        placed++;
      }
    }
    // Two loose shards of crystal somewhere quiet.
    for (let n = 0, tries = 0; n < 2 && tries < 400; tries++) {
      const x = Math.round(isle.cx + (rand() * 2 - 1) * ISLE_HX);
      const y = Math.round(isle.cy + (rand() * 2 - 1) * ISLE_HY);
      if (isleSdf(k, x, y) > -5 || !terrain.free(x, y, 4) || hidesRoad(x, y, 8, 2)) continue;
      if (Math.abs(x - isle.tower.x) < 22 && y > isle.tower.y - 58 && y < isle.tower.y + 20) continue;
      if (taken[k]!.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.6) < 4 + p.r)) continue;
      gems.push({ x, y, big: false, seed: rand(), sea: false });
      taken[k]!.push({ x, y, r: 4 });
      n++;
    }
  }
  for (const s of SEA_STACKS) {
    if (s.big) gems.push({ x: s.x, y: s.y - 7, big: false, seed: rnd(s.x, s.y), sea: true });
  }

  // --- Territory calls, fenced ------------------------------------------------------------------------------------
  const failed = new Set<string>();
  function guard(k: number, what: string, x: number, y: number, fn: () => void, fallback: () => void): void {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    try {
      fn();
    } catch (err) {
      if (!failed.has(k + what)) {
        failed.add(k + what);
        console.error(`board: territory ${k} "${territories[k]!.name}" ${what} threw:`, err);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      fallback();
    }
    g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  const marker = (k: number, w: number, h: number) => (): void => {
    px(g, -w / 2 - 1, -h - 1, w + 2, h + 2, INK);
    px(g, -w / 2, -h, w, h, territories[k]!.color);
  };

  // --- Frame state ------------------------------------------------------------------------------------------------
  const aim: Pt[] = ISLES.map(() => ({ x: 0, y: 0 }));
  let health = new Map<number, { hp: number; at: number }>();
  const towerFire = ISLES.map(() => 0);
  const satFire: number[][] = ISLES.map(() => [0, 0, 0, 0, 0, 0]);
  const towerAt = (k: number): Pt => ({ x: ISLES[k]!.tower.x, y: ISLES[k]!.tower.y - LAND - KNOLL });

  function drawSea(time: number): void {
    const foam = terrain.foam;
    g.fillStyle = '#58b6b6';
    for (let i = 0; i < foam.length; i += 3) {
      const x = foam[i]!;
      const y = foam[i + 1]!;
      const ringKind = foam[i + 2]!;
      if (ringKind === 0) {
        const v = Math.sin(time * 1.6 + x * 0.31 + y * 0.23);
        if (v > -0.5 && v <= 0.25) g.fillRect(x, y, 1, 1);
      } else if (ringKind === 2) {
        if (Math.sin(time * 1.3 + x * 0.27 - y * 0.19) > 0.35) g.fillRect(x, y, 1, 1);
      } else if (Math.sin(time * 0.9 - x * 0.13 + y * 0.41) > 0.8) g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = '#e3fdf8';
    for (let i = 0; i < foam.length; i += 3) {
      if (foam[i + 2] !== 0) continue;
      const x = foam[i]!;
      const y = foam[i + 1]!;
      if (Math.sin(time * 1.6 + x * 0.31 + y * 0.23) > 0.25) g.fillRect(x, y, 1, 1);
    }
    const gl = terrain.glints;
    for (let i = 0; i < gl.length; i += 2) {
      const x = gl[i]!;
      const y = gl[i + 1]!;
      const c = (time * 0.4 + rnd(x, y)) % 1;
      if (c > 0.2) continue;
      g.fillStyle = '#2f9790';
      g.fillRect(x - 1, y, 3, 1);
      if (c > 0.06 && c < 0.14) {
        g.fillStyle = '#c4f7f0';
        g.fillRect(x, y, 1, 1);
      }
    }
  }

  function render(frame: BoardFrame): void {
    const time = frame.time;
    const selected = frame.selected;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(terrain.canvas, 0, 0);
    drawSea(time);

    // Which muzzles are hot, and where each tower is looking.
    const compute = ISLES.map((_, k) => Math.max(0, Math.min(slots[k]!.length, Math.round(frame.compute[k] ?? 2))));
    towerFire.fill(0);
    for (const f of satFire) f.fill(0);
    const shots: { k: number; sat: number; s: ShotState; kind: string }[] = [];
    for (const shot of frame.shots) {
      const k = shot.from;
      if (!(k >= 0 && k < N)) continue;
      const hot = Math.max(0, 1 - shot.age / SHOT_LIFE);
      const target = road.at(shot.to);
      const from = towerAt(k);
      const s: ShotState = {
        x0: from.x, y0: from.y + TOWER_MUZZLE, x1: target.x, y1: target.y - LAND - 5,
        age: shot.age, t: Math.max(0, Math.min(1, shot.age / SHOT_LIFE)), time,
      };
      if (hot >= towerFire[k]!) {
        towerFire[k] = hot;
        aim[k] = { x: s.x1 - from.x, y: s.y1 - from.y };
      }
      const n = compute[k]!;
      // Keyed on the fixed target, not on time minus age: those two clocks drift by a tick and made beams hop.
      const sat = n > 0 ? Math.floor(rnd(shot.to * 997, k) * n) : -1;
      if (sat >= 0) satFire[k]![sat] = Math.max(satFire[k]![sat]!, hot);
      shots.push({ k, sat, s, kind: shot.kind });
    }

    // Selection: the island's outline lights up and a ring marches round the knoll.
    if (selected >= 0 && selected < N) {
      const rim = terrain.rims[selected]!;
      const color = territories[selected]!.color;
      g.fillStyle = color;
      g.globalAlpha = 0.5 + 0.25 * Math.sin(time * 3.5);
      for (let i = 0; i < rim.length; i += 2) g.fillRect(rim[i]!, rim[i + 1]!, 1, 1);
      g.fillStyle = '#ffffff';
      g.globalAlpha = 0.75;
      const march = Math.floor(time * 14);
      for (let i = 0; i < rim.length; i += 2) {
        if ((rim[i]! + rim[i + 1]! * 2 + march) % 24 < 3) g.fillRect(rim[i]!, rim[i + 1]!, 1, 1);
      }
      g.globalAlpha = 1;
      const t = ISLES[selected]!.tower;
      ring(g, t.x, t.y - LAND + 2, KNOLL_RX + 5, KNOLL_RY + 4, color, 3, time * 7);
      ring(g, t.x, t.y - LAND + 3, KNOLL_RX + 5, KNOLL_RY + 4, INK, 3, time * 7);
    }

    // Enemies: resolve positions once.
    const fresh = new Map<number, { hp: number; at: number }>();
    const foes = frame.enemies.map((e) => {
      const p = road.at(e.progress);
      const side = (rnd(e.id, 5) - 0.5) * 3.4;
      const before = health.get(e.id);
      const at = before !== undefined && e.hp < before.hp - (e.burning ? 0.015 : 1e-4) ? time : (before?.at ?? -9);
      fresh.set(e.id, { hp: e.hp, at });
      return { e, x: p.x - p.dy * side, y: p.y + p.dx * side * 0.6, dx: p.dx, dy: p.dy, hurt: Math.max(0, 1 - (time - at) / 0.16) };
    });
    health = fresh;

    // Drop shadows, merged into one mask so overlaps do not double up.
    shade.clearRect(0, 0, W, H);
    for (const p of props) {
      if (p.size === 0) disc(shade, p.x + 4, p.y - LAND + 1, 7, 2.6, '#000');
      else if (p.size === 1) disc(shade, p.x + 2, p.y - LAND, 5, 1.8, '#000');
    }
    for (const c of gems) {
      if (!c.sea) disc(shade, c.x + (c.big ? 3 : 1), c.y - LAND, c.big ? 7 : 3, c.big ? 2.6 : 1, '#000');
    }
    for (let k = 0; k < N; k++) {
      const t = towerAt(k);
      disc(shade, t.x + 6, t.y + 2, 16, 5, '#000');
      for (let n = 0; n < compute[k]!; n++) disc(shade, slots[k]![n]!.x + 3, slots[k]![n]!.y - LAND + 1, 6, 2, '#000');
    }
    disc(shade, portal.x + 5, portal.y - LAND + 1, 13, 3.5, '#000');
    for (const f of foes) disc(shade, f.x + 1, f.y - LAND + 1, f.e.kind === 2 ? 6 : 4, f.e.kind === 2 ? 2.4 : 1.8, '#000');
    g.globalAlpha = 0.3;
    g.drawImage(shadeCanvas, 0, 0);
    g.globalAlpha = 1;

    // Everything that stands up, back to front.
    const items: Item[] = [];
    for (const p of props) {
      const t = territories[p.k]!;
      items.push({
        y: p.y,
        draw: () => guard(p.k, 'drawProp', p.x, p.y - LAND, () => t.drawProp(g, { time, size: p.size, seed: p.seed }), marker(p.k, 2, 4)),
      });
    }
    for (const c of gems) {
      items.push({
        y: c.y,
        draw: () => {
          g.save();
          g.translate(c.x, c.sea ? c.y : c.y - LAND);
          drawCrystal(g, time, c.seed, c.big);
          g.restore();
        },
      });
    }
    for (let k = 0; k < N; k++) {
      const t = territories[k]!;
      const at = towerAt(k);
      const state = {
        time, compute: compute[k]!, selected: selected === k, fire: towerFire[k]!, aimX: aim[k]!.x, aimY: aim[k]!.y,
      };
      items.push({
        y: ISLES[k]!.tower.y,
        draw: () => guard(k, 'drawTower', at.x, at.y, () => t.drawTower(g, state), marker(k, 10, 30)),
      });
      for (let n = 0; n < compute[k]!; n++) {
        const s = slots[k]![n]!;
        const sat = { time, index: n, seed: rnd(k * 7 + n, 2), fire: satFire[k]![n]!, selected: selected === k };
        items.push({
          y: s.y,
          draw: () => guard(k, 'drawSatellite', s.x, s.y - LAND, () => t.drawSatellite(g, sat), marker(k, 4, 9)),
        });
      }
    }
    items.push({
      y: portal.y - 30,
      draw: () => { g.save(); g.translate(Math.round(portal.x), Math.round(portal.y - LAND)); drawPortalBack(g, time); g.restore(); },
    });
    items.push({
      y: portal.y + 0.5,
      draw: () => { g.save(); g.translate(Math.round(portal.x), Math.round(portal.y - LAND)); drawPortalFront(g, time); g.restore(); },
    });
    for (const f of foes) {
      items.push({
        y: f.y,
        draw: () => actors.enemy(g, f.e.kind, f.x, f.y - LAND, {
          time, id: f.e.id, hp: f.e.hp, lap: f.e.lap, dx: f.dx, dy: f.dy, hurt: f.hurt,
          chilled: f.e.chilled, burning: f.e.burning,
        }),
      });
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    // Impacts and projectiles ride above the world.
    for (const b of frame.bursts) {
      const p = road.at(b.progress);
      drawBurst(g, p.x, p.y - LAND, b.age, b.color, rnd(b.progress * 997, 1));
    }
    for (const { k, sat, s, kind } of shots) {
      const t = territories[k]!;
      const effect = kind || t.effect;
      if (t.drawShot !== undefined) guard(k, 'drawShot', 0, 0, () => t.drawShot!(g, s), () => drawDefaultShot(g, effect, t.color, s, false));
      else drawDefaultShot(g, effect, t.color, s, false);
      if (sat >= 0) {
        const p = slots[k]![sat]!;
        drawDefaultShot(g, effect, t.color, { ...s, x0: p.x, y0: p.y - LAND + SAT_MUZZLE }, true);
      }
    }
    drawGulls(g, time, W, H);
  }

  // --- Nameplates, at full resolution ---------------------------------------------------------------------------
  const FONT = '600 100px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
  const widths = new Map<string, number>();
  function plate(k: number): { x: number; y: number; w: number; h: number; font: number } {
    const name = territories[k]!.name;
    let unit = widths.get(name);
    if (unit === undefined) {
      out.save();
      out.font = FONT;
      unit = out.measureText(name).width / 100;
      out.restore();
      widths.set(name, unit);
    }
    // Keep the names legible when four islands fit across a phone.
    const cssScale = W / (canvas.clientWidth || W);
    let font = Math.max(9, Math.min(20, 10.5 * cssScale));
    const chrome = 18.5;
    if (unit * font + chrome > 150) font = (150 - chrome) / unit;
    const w = unit * font + chrome;
    const h = Math.max(15, font + 5);
    const x = Math.max(3, Math.min(W - 3 - w, ISLES[k]!.cx - w / 2));
    return { x, y: k < ROW ? 2 : H - 2 - h, w, h, font };
  }

  // Each plate is painted once per (scale, name, state) into its own small canvas: soft shadows are costly to redo.
  const PAD = 8;
  const plateCache = new Map<string, HTMLCanvasElement>();
  function paintPlate(k: number, S: number, on: boolean): HTMLCanvasElement {
    const t = territories[k]!;
    const p = plate(k);
    const c = document.createElement('canvas');
    c.width = Math.ceil((p.w + PAD * 2) * S);
    c.height = Math.ceil((p.h + PAD * 2) * S);
    const o = c.getContext('2d')!;
    const x = PAD * S;
    const y = PAD * S;
    const w = p.w * S;
    const h = p.h * S;
    o.shadowColor = on ? t.color : 'rgba(0, 3, 12, 0.7)';
    o.shadowBlur = (on ? 5 : 3) * S;
    o.shadowOffsetY = on ? 0 : 0.6 * S;
    o.fillStyle = on ? 'rgba(20, 26, 46, 0.97)' : 'rgba(10, 14, 27, 0.9)';
    o.beginPath();
    o.roundRect(x, y, w, h, 3.6 * S);
    o.fill();
    o.shadowColor = 'transparent';
    o.lineWidth = (on ? 0.8 : 0.5) * S;
    o.strokeStyle = on ? t.color : 'rgba(170, 195, 255, 0.26)';
    o.stroke();
    if (on) {
      // A small pointer towards the island.
      const mx = x + w / 2;
      const dir = k < ROW ? 1 : -1;
      const edge = k < ROW ? y + h : y;
      o.fillStyle = t.color;
      o.beginPath();
      o.moveTo(mx - 2.6 * S, edge + dir * 0.2 * S);
      o.lineTo(mx + 2.6 * S, edge + dir * 0.2 * S);
      o.lineTo(mx, edge + dir * 3 * S);
      o.closePath();
      o.fill();
    }
    // The gem.
    const gx = x + 8.2 * S;
    const gy = y + h / 2;
    const r = 3.1 * S;
    const facet = (color: string, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void => {
      o.fillStyle = color;
      o.beginPath();
      o.moveTo(ax, ay);
      o.lineTo(bx, by);
      o.lineTo(cx, cy);
      o.closePath();
      o.fill();
    };
    o.shadowColor = t.color;
    o.shadowBlur = (on ? 4 : 1.5) * S;
    o.fillStyle = t.color;
    o.beginPath();
    o.moveTo(gx, gy - r);
    o.lineTo(gx + r, gy);
    o.lineTo(gx, gy + r);
    o.lineTo(gx - r, gy);
    o.closePath();
    o.fill();
    o.shadowColor = 'transparent';
    facet(mix(t.color, '#ffffff', 0.6), gx, gy - r, gx, gy, gx - r, gy);
    facet(mix(t.color, '#05060f', 0.35), gx, gy + r, gx, gy, gx + r, gy);
    // The name.
    o.font = FONT.replace('100px', `${p.font * S}px`);
    o.textBaseline = 'middle';
    o.textAlign = 'left';
    o.fillStyle = on ? '#ffffff' : '#e3e9f6';
    o.fillText(t.name, x + 13.5 * S, gy + 0.35 * S);
    return c;
  }

  function drawPlates(S: number, selected: number): void {
    for (let k = 0; k < N; k++) {
      const on = selected === k;
      const p = plate(k);
      // The lettering size follows the CSS width, so it is part of the key: a resize repaints the plate.
      const key = `${k}|${S}|${p.font.toFixed(2)}|${on ? 1 : 0}|${territories[k]!.name}|${territories[k]!.color}`;
      let img = plateCache.get(key);
      if (img === undefined) {
        if (plateCache.size > 64) plateCache.clear();
        img = paintPlate(k, S, on);
        plateCache.set(key, img);
      }
      out.drawImage(img, Math.round((p.x - PAD) * S), Math.round((p.y - PAD) * S));
    }
  }

  function scale(): number {
    const cssWidth = canvas.clientWidth;
    if (!(cssWidth > 0)) return 4;
    const exact = (cssWidth * (window.devicePixelRatio || 1)) / W;
    return Math.max(2, Math.min(6, Math.ceil(exact - 0.08)));
  }

  function draw(frame: BoardFrame): void {
    render(frame);
    const S = scale();
    if (canvas.width !== W * S || canvas.height !== H * S) {
      canvas.width = W * S;
      canvas.height = H * S;
    }
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.imageSmoothingEnabled = false;
    out.drawImage(buffer, 0, 0, W * S, H * S);
    drawPlates(S, frame.selected);
  }

  function hit(nx: number, ny: number): number {
    if (!(nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1)) return -1;
    const x = nx * W;
    const y = ny * H;
    for (let k = 0; k < N; k++) {
      const p = plate(k);
      if (x >= p.x - 2 && x <= p.x + p.w + 2 && y >= p.y - 2 && y <= p.y + p.h + 2) return k;
    }
    for (let k = 0; k < N; k++) {
      const t = towerAt(k);
      if (Math.abs(x - t.x) <= 17 && y >= t.y - 52 && y <= t.y + 6) return k;
    }
    const under = terrain.owner[Math.min(H - 1, Math.floor(y)) * W + Math.min(W - 1, Math.floor(x))]!;
    if (under >= 0) return under;
    for (let k = 0; k < N; k++) {
      const c = ISLES[k]!;
      if (Math.abs(x - c.cx) <= ISLE_HX + 5 && y >= c.cy - ISLE_HY - LAND - 5 && y <= c.cy + ISLE_HY + 5) return k;
    }
    return -1;
  }

  return { draw, hit };
}
