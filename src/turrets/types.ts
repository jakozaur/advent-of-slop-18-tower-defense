import type { Ctx } from '../territory';

export interface TurretState {
  tier: number; // permanent construction tier of this pair, 2 through 6
  side: -1 | 1; // left or right partner
  time: number; // seconds for idle animation
  build: number; // linear deployment progress 0..1, then stays 1
  fire: number; // recoil/flash, 1 down to 0
  active: boolean;
}
export interface Turret {
  name: string; // unique short name for this defense
  origin: string; // short one-sentence design inspiration, max 90 characters
  muzzle: [number, number]; // barrel/energy core at rest
  draw: (ctx: Ctx, s: TurretState) => void;
}
