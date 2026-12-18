// Each model describes its own targeting preference and graphic. The engine
// selects live targets in range, locks IDs, and applies all effects at impact.
export interface Target {
  id: number;
  distance: number; // 0..1, one trip from portal to data center
  health: number;
  max: number;
  kind: number; // 0 virus, 1 runner, 2 armored
  slow: number;
  burn: number;
  burnDps: number;
  mark: number;
}
export interface Impact {
  slow?: number; // seconds
  burn?: number; // seconds
  burnDps?: number; // multiplier of base damage per second
  push?: number; // fraction of the route, engine clamps to current sector
  mark?: number; // seconds
}
export type Attack = (
  targets: readonly Readonly<Target>[], // nonempty, frontmost first
  strike: (enemy: Readonly<Target>, multiplier: number, status?: Impact) => void,
  level: number, // 1..6
) => void;

export interface Kit {
  attack: Attack;
  cost: number; // training units to reach L2, +50% of base per subsequent upgrade
  muzzle: [number, number]; // x,y relative to tower base
  glyph: string; // closed SVG path (Path2D), tip facing right, within -6..6
  upgrade: (level: number) => string; // short description of the given release
  pleas: string[]; // three or more English pleas for compute, 70 characters max
  local?: { lang: 'fr' | 'zh-Hans'; text: string; translation: string };
}
