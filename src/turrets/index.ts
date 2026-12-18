import fable from './fable';
import grok from './grok';
import kimi from './kimi';
import deepseek from './deepseek';
import mistral from './mistral';
import glm from './glm';
import neon from './neon';
import meta from './meta';
import astra from './astra';
import type { Turret } from './types';

export const turrets: Turret[] = [fable, grok, kimi, deepseek, mistral, glm, neon, meta, astra];

// Anchor points relative to the island center. Keep the two road axes clear.
const pairs = [
  [
    [-40, 32],
    [40, 32],
  ],
  [
    [-19, 32],
    [19, 32],
  ],
  [
    [-61, 29],
    [61, 29],
  ],
  [
    [19, -11],
    [40, -11],
  ],
  [
    [-61, -11],
    [61, -11],
  ],
] as const;
export function socket(gun: number, side: -1 | 1): readonly [number, number] {
  return gun === 0 ? [-31, -12] : pairs[gun - 1]![side === -1 ? 0 : 1];
}

export function deployment(age: number, side: -1 | 1) {
  return Math.max(0, Math.min(1, (age - (side === 1 ? 0.13 : 0)) / 0.87));
}
