// World layout for the board: eight islands in a 4 x 2 block, the road loop, tower sites. All coordinates are
// ground coordinates in art pixels. A ground point (x, y) at elevation e is drawn at screen (x, y - e).

export const W = 640;
export const H = 320;
/** Height of the island tops above the sea. */
export const LAND = 10;
/** Extra height of the knoll under each tower. */
export const KNOLL = 5;
/** Ground rows needed to cover the screen once land is lifted by LAND + KNOLL. */
export const GH = H + LAND + KNOLL + 2;

export const ROAD_R = 5.6;
export const ROAD_SQ = 0.66;
export const KNOLL_RX = 19;
export const KNOLL_RY = 9;

export interface Pt {
  x: number;
  y: number;
}

export interface Isle {
  cx: number;
  cy: number;
  tower: Pt;
  /** Preferred satellite sites, in upgrade order. The board nudges them onto free ground. */
  slots: Pt[];
  crystal: Pt;
}

export const ISLE_HX = 70;
export const ISLE_HY = 55;
const ISLE_R = 26;
/** Centre lines of the sea channels: three running north-south, one east-west. */
export const CHANNEL_X = [162, 320, 478];
export const CHANNEL_Y = 166;

const at = (cx: number, cy: number, tower: [number, number], crystal: [number, number], slots: [number, number][]): Isle => ({
  cx,
  cy,
  tower: { x: cx + tower[0], y: cy + tower[1] },
  crystal: { x: cx + crystal[0], y: cy + crystal[1] },
  slots: slots.map(([x, y]) => ({ x: cx + x, y: cy + y })),
});

// Clockwise from the top left: across the top, back along the bottom. Offsets are from the island centre.
export const ISLES: Isle[] = [
  at(83, 95, [17, -2], [51, -29], [[44, 9], [-20, -25], [26, 46], [-60, 9], [55, 43], [-27, 11]]),
  at(241, 95, [0, -4], [-50, -27], [[-28, 9], [29, 5], [0, 23], [-44, 41], [52, 31], [60, -19]]),
  at(399, 95, [2, -4], [50, -30], [[-27, 6], [31, 8], [4, 22], [46, 44], [-50, 40], [-58, -16]]),
  at(557, 95, [-13, -4], [46, -25], [[-40, 5], [15, 7], [-12, 21], [30, 43], [-53, 41], [38, -3]]),
  at(557, 237, [-14, -6], [-48, -33], [[14, 3], [-41, 7], [22, -29], [-6, 49], [60, 13], [-53, 47]]),
  at(399, 237, [0, -8], [52, -31], [[-28, 3], [28, 3], [0, 43], [-54, 13], [54, 13], [-44, -29]]),
  at(241, 237, [0, -8], [-52, -30], [[28, 2], [-28, 4], [2, 16], [56, 40], [-56, 42], [46, -30]]),
  at(83, 237, [17, -6], [54, -31], [[-10, 3], [45, 7], [-20, -29], [10, 49], [-60, -1], [56, 47]]),
];

// Road control points. Each list starts where the road lands on its island and ends just before the next landing,
// so the bridge to the next island belongs to the territory it leaves.
const ROUTE: [number, number][][] = [
  [[41, 146], [37, 124], [39, 102], [51, 86], [66, 92], [73, 110], [91, 124], [115, 127], [137, 121], [153, 116]],
  [[171, 116], [187, 104], [203, 110], [213, 130], [239, 137], [265, 131], [279, 112], [295, 100], [311, 104]],
  [[329, 104], [343, 116], [359, 134], [386, 139], [411, 130], [430, 137], [448, 127], [458, 109], [469, 112]],
  [[487, 112], [503, 110], [517, 124], [543, 133], [567, 130], [587, 116], [605, 116], [611, 132], [603, 150]],
  [[601, 182], [605, 206], [601, 230], [591, 254], [567, 268], [539, 268], [511, 270], [487, 262]],
  [[469, 262], [455, 275], [435, 280], [419, 266], [399, 256], [379, 265], [363, 280], [345, 276], [329, 262]],
  [[311, 262], [295, 253], [277, 261], [262, 278], [240, 283], [218, 278], [204, 261], [188, 253], [171, 262]],
  [[153, 262], [129, 270], [101, 270], [73, 262], [53, 244], [43, 222], [41, 200], [41, 182]],
];

// ---------------------------------------------------------------------------------------------------------------
// Noise

export function hash2(x: number, y: number, s = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function vnoise(x: number, y: number, s = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s);
  const b = hash2(xi + 1, yi, s);
  const c = hash2(xi, yi + 1, s);
  const d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(x: number, y: number, s = 0): number {
  return vnoise(x, y, s) * 0.62 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.38;
}

// ---------------------------------------------------------------------------------------------------------------
// Islands

/** Signed distance to the clean outline of island k: negative inside. */
export function isleSdf(k: number, x: number, y: number): number {
  const isle = ISLES[k]!;
  const qx = Math.abs(x - isle.cx) - (ISLE_HX - ISLE_R);
  const qy = Math.abs(y - isle.cy) - (ISLE_HY - ISLE_R);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - ISLE_R;
}

/** The same outline, eaten into coves and pushed into headlands. */
export function isleRough(k: number, x: number, y: number): number {
  const clean = isleSdf(k, x, y);
  if (clean < -30 || clean > 3) return clean;
  // Bend the outline with slow noise, then fray it with fast noise. Never past the clean outline, so the
  // channels between islands stay open.
  const wx = (vnoise(x * 0.024, y * 0.032, 200 + k * 7) - 0.5) * 26;
  const wy = (vnoise(x * 0.024, y * 0.032, 300 + k * 7) - 0.5) * 20;
  const d = isleSdf(k, x + wx, y + wy) + 4.5
    + 6 * (vnoise(x * 0.06, y * 0.08, 40 + k * 17) - 0.5)
    + 3 * (vnoise(x * 0.18, y * 0.22, 90 + k * 31) - 0.5);
  return Math.max(d, clean - 3);
}

// ---------------------------------------------------------------------------------------------------------------
// Road

export interface Road {
  /** Position at loop progress p (any real, wraps), plus the unit direction of travel. */
  at(p: number): { x: number; y: number; dx: number; dy: number };
  /** Dense samples of the whole loop, in order, for painting. */
  samples: Pt[];
  /** Length in pixels of each territory's share of the loop. */
  lengths: number[];
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
}

export function buildRoad(): Road {
  const flat: [number, number][] = [];
  const startAt: number[] = [];
  for (const leg of ROUTE) {
    startAt.push(flat.length);
    for (const p of leg) flat.push(p);
  }
  const n = flat.length;
  const STEPS = 24;
  const legs: { pts: Pt[]; cum: number[] }[] = [];
  const samples: Pt[] = [];
  const last = ROUTE.length - 1;
  for (let k = 0; k <= last; k++) {
    const from = startAt[k]!;
    const to = k === last ? n : startAt[k + 1]!;
    const pts: Pt[] = [];
    for (let i = from; i < to; i++) {
      const a = flat[(i - 1 + n) % n]!;
      const b = flat[i]!;
      const c = flat[(i + 1) % n]!;
      const d = flat[(i + 2) % n]!;
      for (let s = 0; s < STEPS; s++) {
        const t = s / STEPS;
        pts.push({ x: catmull(a[0], b[0], c[0], d[0], t), y: catmull(a[1], b[1], c[1], d[1], t) });
      }
    }
    const next = flat[to % n]!;
    pts.push({ x: next[0], y: next[1] });
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
    }
    legs.push({ pts, cum });
    for (let i = 0; i < pts.length - 1; i++) samples.push(pts[i]!);
  }

  const lengths = legs.map((l) => l.cum[l.cum.length - 1]!);
  function at(p: number): { x: number; y: number; dx: number; dy: number } {
    let q = (p - Math.floor(p)) * legs.length;
    let k = Math.floor(q);
    if (k > last) { k = last; q = legs.length; }
    const leg = legs[k]!;
    // Equal travel time per island keeps combat fair. Use a cubic Hermite
    // curve with shared endpoint speeds so a bridge never causes a speed jump.
    const total = lengths[k]!;
    const u = q - k;
    const before = lengths[(k + last) % legs.length]!;
    const after = lengths[(k + 1) % legs.length]!;
    const want = u * total + u * (1 - u) * ((1 - u) * (before - total) - u * (after - total)) / 2;
    let lo = 0;
    let hi = leg.cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (leg.cum[mid]! <= want) lo = mid;
      else hi = mid;
    }
    const a = leg.pts[lo]!;
    const b = leg.pts[hi]!;
    const span = leg.cum[hi]! - leg.cum[lo]! || 1;
    const f = (want - leg.cum[lo]!) / span;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len };
  }

  return { at, samples, lengths };
}
