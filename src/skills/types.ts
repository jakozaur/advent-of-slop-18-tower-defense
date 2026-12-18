export interface Target {
  distance: number;
  health: number;
  max: number;
  kind: number;
  slow: number;
  burn: number;
  burnDps: number;
}

export type Attack = (targets: Target[], strike: (enemy: Target, multiplier: number) => void, damage: number) => void;
