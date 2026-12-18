import { INK, glow, mix, px, rnd, sprite, type Ctx, type Territory } from '../territory';

const COLOR = '#ff4fd8';

// Obsidian volcanic stone ramp (upper-left lit: h -> l -> b -> d -> k)
const OBS_HI = '#a68fc2';
const OBS_LIT = '#786394';
const OBS_BASE = '#524069';
const OBS_DARK = '#362947';
const OBS_DEEP = '#241b30';

// Forged plum-bronze furnace trim
const TRIM_HI = '#a85c74';
const TRIM_MID = '#6e3b52';
const TRIM_DARK = '#3d2438';

// Molten lava and neon magenta plasma palette
const MAGMA_DEEP = '#8a145c';
const MAGMA_MID = '#d92399';
const MAGMA_PINK = '#ff9ef0';
const LAVA_ORANGE = '#ff5e2b';
const LAVA_GOLD = '#ffb83d';
const CORE_WHITE = '#fff2fb';

// 32x44 volcanic obsidian stronghold placed at (-16, -39) -> x: -16..15, y: -39..4
const TOWER_ART: readonly string[] = [
  '.....KK..................KK.....',
  '....KhlK................KbdK....',
  '....KhlbK..KK......KK..KbdkK....',
  '.....KhlbKKlbK....KbdKKbdkK.....',
  '.....KhlbKKlbK....KdkKKbdkK.....',
  '......KhllKlbKvvvvKdkKbddK......',
  '......KKhlbKvmoggoMvKbddKK......',
  '.....KKRhlbKmoMwwMvmKbdkrKK.....',
  '....KRrlKbbKKvmgoMvKKdkKdzkK....',
  '....KRRlKbbbKKmmmmKKddkKdzkK....',
  '.....KKhllbbbuKooKubdddkkKK.....',
  '......KhlbbblbKMgKbddddkkK......',
  '......KRRrbbbbKooKbbbbzzkK......',
  '.......KKhlbbbKMgKbdddkKK.......',
  '........KhlbbbKooKbdddkK........',
  '....KK..KhlWbbKMgKbdWdkK..KK....',
  '...KhlK.KhWWbbKooKbdWWkK.KbdK...',
  '...KhlbKKhWWbbKMgKbdWWkKKbdkK...',
  '....KhlbKhWWbbKooKbdWWkKbdkK....',
  '....KhlbbKhlbbKMgKbddkKbddkK....',
  '.....KhlbKhlbbKooKbddkKbdkK.....',
  '.....KhlbKhlbbKMgKbddkKbdkK.....',
  '....KKhlbKhlbuKooKubdkKbdkKK....',
  '...KhhlllbKRRrKMgKrzzKbdddkkK...',
  '...KhlbRrbKhlbKooKbdkKbzdkddK...',
  '....KKhllbKhlbKMgKbdkKbddkkK....',
  '...KKhhllbbbbbKooKbbbbbdddkKK...',
  '..KhhlllbbRrbKKMMKKrzrbbdddkkK..',
  '.KhhllbbbKfKhlbKKbdhKfKbbdddkkK.',
  '.KhlbbbbKffKRRrKKrzzKffKbbdddkK.',
  'KKhlbbbKffKhlbKvvKbdkKffKbbddkKK',
  'KhhllbbKffKhlKvmmvKdkKffKbbdddkK',
  'KhlbbbbKffKhlKmoomKdkKffKbbdddkK',
  'KhlbbblKffKhlKoMgoKdkKffKbddddkK',
  'KhlbbbbKffKhlKmoomKdkKffKbddddkK',
  'KdbbbbbKffKhlKvmMvKdkKffKbddddkK',
  'KKhllbbKffKhlKmoomKdkKffKbdddkKK',
  '.KhlbbbKffKhlKoggoKdkKffKbdddkK.',
  '.KKhlbbKmmKhlKMMMMKdkKmmKbddkKK.',
  '..KKhllKmmKhlbKKKKbdkKmmKddkKK..',
  '...KKhlbKKhlllbbbbdddkKKbdkKK...',
  '.....KKhllbbuubbbbuuddddkKK.....',
  '.......KKhhllbbbbddddkkKK.......',
  '..........KKKKKKKKKKKK..........',
];

// Floating orbital obsidian shards unlocked at compute >= 4 (5x9)
const SHARD_ART: readonly string[] = [
  '..K..',
  '.KlK.',
  '.KlK.',
  'KhlbK',
  'KlMbK',
  'KbMdK',
  '.KbK.',
  '.KdK.',
  '..K..',
];

// 10x13 horned obsidian magma-brazier satellite placed at (-5, -11) -> x: -5..4, y: -11..1
const SAT_ART: readonly string[] = [
  '.KK....KK.',
  'KhlK..KbdK',
  'KhlK..KdkK',
  '.KlbKKbdK.',
  '.KRRoozzK.',
  '..KlMmdK..',
  '..KboMdK..',
  '.KhloodkK.',
  'KhhllbddkK',
  'KhlbmmddkK',
  'KdbbbbbdkK',
  '.KKlbbdkK.',
  '..KKKKKK..',
];

// Prop size 0 variant 0: jagged obsidian spire with lava fissure (12x21, at -6, -20)
const PROP_SPIRE: readonly string[] = [
  '.....KK.....',
  '....KhlK....',
  '....KhlbK...',
  '...KhlbdkK..',
  '...KhlMdkK..',
  '..KhlbMdkK..',
  '..KhlobdkK..',
  '..KhlMbbkK..',
  '.KhlboMdkK..',
  '.KhllMmdkKK.',
  '.KhlbooddkK.',
  'KhhllMmbdkK.',
  'KhlbboMddkK.',
  'KhlbbMmdkkK.',
  'KhlbbooddkK.',
  'KdbbbMmdkkK.',
  'KhlbbomddkK.',
  'KdbbbMmddkK.',
  '.KKlbbddkKK.',
  '..KKbbddKK..',
  '....KKKK....',
];

// Prop size 0 variant 1: volcanic fumarole chimney (14x17, at -7, -16)
const PROP_VENT: readonly string[] = [
  '....KKKKKK....',
  '...KhlggbdK...',
  '...KhlMobdK...',
  '...KKhllbdK...',
  '..KhhllbddkK..',
  '..KhlbboddkK..',
  '..KhlbMmddkK..',
  '.KhhllbmdddkK.',
  '.KhlbboodddkK.',
  '.KhlbbMmdddkK.',
  'KhhllbbmddddkK',
  'KhlbbbooddddkK',
  'KhlbbbbdddddkK',
  'KdbbbbbdddddkK',
  '.KKhlbbbddkKK.',
  '..KKlbbddkKK..',
  '....KKKKKK....',
];

// Prop size 0 variant 2: neon magma crystal cluster (14x19, at -7, -18)
const PROP_CRYSTAL: readonly string[] = [
  '......KK......',
  '.....KpMK.....',
  '.....KwMmK....',
  '..KK.KpMmK....',
  '.KpMKpMmvK.KK.',
  '.KwMpMMmvKKpMK',
  '.KpMMmMmvKpMmK',
  '..KMMmMmvKMMmK',
  '..KMmvMmvKMmvK',
  '...KmvKmvKmvK.',
  '..KKhlKhlKdkK.',
  '.KhhllbbdddkK.',
  '.KhlbbMmdddkK.',
  'KhhllbmdddddkK',
  'KhlbbbbdddddkK',
  'KdbbbbbdddddkK',
  '.KKhlbbdddkKK.',
  '..KKlbbddkKK..',
  '....KKKKKK....',
];

// Prop size 1 variant 0: cracked basalt boulder (10x9, at -5, -8)
const PROP_BOULDER: readonly string[] = [
  '..KKKKKK..',
  '.KhhllbdK.',
  'KhhllMbdkK',
  'KhlboMddkK',
  'KhlbMmddkK',
  'KdbbbmddkK',
  'KdbbbbddkK',
  '.KKlbbdkK.',
  '..KKKKKK..',
];

// Prop size 1 variant 1: bubbling lava mound (10x7, at -5, -6)
const PROP_MOUND: readonly string[] = [
  '..KKKKKK..',
  '.KlmoomdK.',
  'KhlMggMdkK',
  'KhlbmmddkK',
  'KdbbbbbdkK',
  '.KKlbbdkK.',
  '..KKKKKK..',
];

// Prop size 1 variant 2: mini neon crystal outcrop (10x10, at -5, -9)
const PROP_SHARDS: readonly string[] = [
  '....KK....',
  '...KpMK...',
  '.KKwMmKK..',
  'KpMpMmvMK.',
  'KMmMmvMmK.',
  '.KmvKmvKK.',
  'KhlbbdddkK',
  'KdbbbbddkK',
  '.KKlbbdkK.',
  '..KKKKKK..',
];

// Prop size 2 variant 0: glowing lava fissure (7x4, at -3, -3)
const PROP_CRACK: readonly string[] = [
  '.KK.KK.',
  'KmoMmvK',
  '.KKmKK.',
  '...K...',
];

// Prop size 2 variant 1: basalt pebbles (7x4, at -3, -3)
const PROP_PEBBLES: readonly string[] = [
  '.KK....',
  'KhlK.KK',
  'KbdkKbd',
  '.KK..KK',
];

// Prop size 2 variant 2: smoldering cinder rock (5x4, at -2, -3)
const PROP_CINDER: readonly string[] = [
  '.KKK.',
  'KloMK',
  'KbdkK',
  '.KKK.',
];

function drawFlame(
  ctx: Ctx,
  cx: number,
  baseY: number,
  height: number,
  phase: number,
  hot: number,
): void {
  const sway = Math.round(Math.sin(phase) * 0.8);
  for (let i = 0; i < height; i++) {
    const frac = i / Math.max(1, height - 1);
    const y = baseY - i;
    const dx = i >= Math.floor(height * 0.55) ? sway : 0;
    const halfW = i === 0 ? 1 : i < height - 2 ? 1 : 0;
    const color =
      i === 0
        ? hot > 0.5
          ? CORE_WHITE
          : LAVA_GOLD
        : frac < 0.45
          ? LAVA_ORANGE
          : frac < 0.8
            ? COLOR
            : MAGMA_PINK;
    px(ctx, cx - halfW + dx, y, halfW * 2 + 1, 1, color);
  }
}

function drawSparkLine(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  phase: number,
  color: string,
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  if (steps <= 0) return;
  for (let i = 1; i < steps; i += 2) {
    const f = i / steps;
    const jitter = Math.round(Math.sin(phase * 11 + i * 2.7));
    const sx = Math.round(x0 + (x1 - x0) * f);
    const sy = Math.round(y0 + (y1 - y0) * f) + jitter;
    px(ctx, sx, sy, 1, 1, i % 4 === 1 ? CORE_WHITE : color);
  }
}

const territory: Territory = {
  name: 'Neon',
  color: COLOR,
  ability: 'Neon Wildfire',
  description: 'Spreads burning magma bolts to unburned foes, searing them over time.',
  damage: 10,
  interval: 1,
  effect: 'burn',
  biome: {
    ground: ['#2b2236', '#3f334d', '#594a69'],
    cliff: ['#1e1729', '#342842', '#524064'],
    speck: '#ff5cd9',
  },

  drawTower(ctx, s) {
    const compute = Math.max(0, Math.min(6, Math.round(s.compute)));
    const lit = compute > 0;
    const pulse = 0.5 + 0.5 * Math.sin(s.time * 2.8);
    const fastPulse = 0.5 + 0.5 * Math.sin(s.time * 5.2);
    const heat = lit ? Math.min(1, 0.25 + compute * 0.125 + s.fire * 0.4) : 0;

    // Aim direction unit vector (subtle lean when idle, surge when firing)
    const aimLen = Math.hypot(s.aimX, s.aimY);
    const dirX = aimLen > 0.001 ? s.aimX / aimLen : 0;
    const dirY = aimLen > 0.001 ? s.aimY / aimLen : 0;

    // Dynamic colors reacting to compute, pulse, selection, and fire
    const magmaDeep = lit ? MAGMA_DEEP : '#331c2e';
    const magmaMid = lit ? mix(MAGMA_MID, COLOR, pulse * 0.35 + s.fire * 0.5) : '#46223a';
    const magmaBright = lit ? mix(COLOR, MAGMA_PINK, fastPulse * 0.35 + s.fire * 0.6) : '#592946';
    const lavaOrange = lit ? mix(LAVA_ORANGE, LAVA_GOLD, pulse * 0.4 + s.fire * 0.5) : '#4a2335';
    const lavaGold = lit ? mix(LAVA_GOLD, CORE_WHITE, fastPulse * 0.35 + s.fire * 0.6) : '#5e2e40';
    const coreHot = lit ? CORE_WHITE : '#753955';
    const windowColor =
      compute >= 2
        ? mix(COLOR, CORE_WHITE, 0.2 + (compute - 2) * 0.12 + pulse * 0.2 + s.fire * 0.4)
        : compute === 1
          ? MAGMA_DEEP
          : '#261a33';
    const runeColor =
      compute >= 3
        ? mix(COLOR, CORE_WHITE, 0.15 + (compute - 3) * 0.15 + fastPulse * 0.25 + s.fire * 0.4)
        : OBS_DARK;
    const spoutColor =
      compute >= 2
        ? mix(LAVA_ORANGE, COLOR, 0.3 + pulse * 0.45)
        : compute === 1
          ? MAGMA_DEEP
          : '#2b1e38';

    // Subtle selection rim boost on top bevels
    const hiStone = s.selected ? mix(OBS_HI, MAGMA_PINK, 0.28 + pulse * 0.12) : OBS_HI;

    // Base stronghold sprite (x: -16..15, y: -39..4)
    sprite(
      ctx,
      TOWER_ART,
      {
        K: INK,
        k: OBS_DEEP,
        d: OBS_DARK,
        b: OBS_BASE,
        l: OBS_LIT,
        h: hiStone,
        z: TRIM_DARK,
        r: TRIM_MID,
        R: s.fire > 0.2 ? mix(TRIM_HI, MAGMA_PINK, s.fire * 0.6) : TRIM_HI,
        v: magmaDeep,
        m: magmaMid,
        M: magmaBright,
        o: lavaOrange,
        g: lavaGold,
        w: coreHot,
        W: windowColor,
        u: runeColor,
        f: spoutColor,
      },
      -16,
      -39,
    );

    // Animated lava flow up central fissure and down twin front spouts
    if (lit) {
      const flowStep = Math.floor(s.time * (3 + compute * 0.8));
      for (let i = 0; i < 4; i++) {
        const fy = -14 - ((flowStep + i * 4) % 15);
        px(ctx, -1 + ((i + flowStep) & 1), fy, 1, 1, i % 2 === 0 ? CORE_WHITE : LAVA_GOLD);
      }

      if (compute >= 2) {
        const dropStep = Math.floor(s.time * (4 + compute * 0.9));
        for (let i = 0; i < 3; i++) {
          const sy = -10 + ((dropStep + i * 3) % 9);
          const col = i === 0 ? CORE_WHITE : i === 1 ? LAVA_GOLD : MAGMA_PINK;
          px(ctx, -6, sy, 1, 1, col);
          px(ctx, 5, sy, 1, 1, col);
        }
      }

      // Bubbling furnace gate sparks
      const gateSparkX = -2 + ((Math.floor(s.time * 5) * 3) % 4);
      const gateSparkY = -7 + ((Math.floor(s.time * 4) * 2) % 6);
      px(ctx, gateSparkX, gateSparkY, 1, 1, CORE_WHITE);
    }

    // Firing inner-horn rim flash
    if (s.fire > 0.25) {
      const rimCol = s.fire > 0.6 ? CORE_WHITE : MAGMA_PINK;
      px(ctx, -9, -36, 1, 3, rimCol);
      px(ctx, 8, -36, 1, 3, rimCol);
      px(ctx, -10, -38, 1, 2, COLOR);
      px(ctx, 9, -38, 1, 2, COLOR);
    }

    // Compute >= 3: twin shoulder braziers ignite on the wing ledges (x: -11 and +10, y: -17..-21)
    if (compute >= 3) {
      const brazierH = compute >= 5 ? 5 : 4;
      drawFlame(ctx, -11, -17, brazierH, s.time * 4.5, heat);
      drawFlame(ctx, 10, -17, brazierH, s.time * 4.5 + 1.9, heat);
      glow(ctx, -11, -19, 3, COLOR, 0.35 + s.fire * 0.3);
      glow(ctx, 10, -19, 3, COLOR, 0.35 + s.fire * 0.3);
    }

    // Compute >= 5: glowing magma-vein conduits surge down outer wing-buttresses
    if (compute >= 5) {
      const veinCol = fastPulse > 0.5 ? MAGMA_PINK : COLOR;
      px(ctx, -11, -21, 1, 3, veinCol);
      px(ctx, 10, -21, 1, 3, veinCol);
      px(ctx, -13, -10, 1, 4, LAVA_ORANGE);
      px(ctx, 12, -10, 1, 4, LAVA_ORANGE);
    }

    // Central levitating Neon Caldera Core
    const bob = lit ? Math.round(Math.sin(s.time * 2.4) * 1.3) : 0;
    const surge = Math.round(s.fire * 2);
    const leanX = lit && aimLen > 0.001 ? Math.round(dirX * (0.8 + surge)) : 0;
    const leanY = lit && aimLen > 0.001 ? Math.round(dirY * (0.5 + surge * 0.7)) : 0;
    const coreX = Math.max(-4, Math.min(3, leanX));
    const coreY = lit ? Math.max(-44, Math.min(-37, -41 + bob + leanY)) : -36;

    // Compute >= 4: twin levitating obsidian crown shards flank the caldera
    if (compute >= 4) {
      const shardBobL = Math.round(Math.sin(s.time * 2.3) * 1.5);
      const shardBobR = Math.round(Math.sin(s.time * 2.3 + Math.PI) * 1.5);
      const shardPal = {
        K: INK,
        d: OBS_DARK,
        b: OBS_BASE,
        l: OBS_LIT,
        h: hiStone,
        M: compute >= 6 || s.fire > 0.2 ? CORE_WHITE : magmaBright,
      };
      // Left shard x: -17..-13, y: -45..-35; right shard x: 12..16, y: -45..-35
      sprite(ctx, SHARD_ART, shardPal, -17, -44 + shardBobL, false);
      sprite(ctx, SHARD_ART, shardPal, 12, -44 + shardBobR, true);

      // Plasma arc tethers between shards and central core at compute >= 5
      if (compute >= 5 || s.fire > 0.15) {
        drawSparkLine(ctx, -12, -40 + shardBobL, coreX - 2, coreY, s.time, COLOR);
        drawSparkLine(ctx, 11, -40 + shardBobR, coreX + 2, coreY, s.time + 1.1, COLOR);
      }
    }

    if (!lit) {
      // Dormant cooled cinder resting inside the crater
      px(ctx, -2, -37, 4, 3, INK);
      px(ctx, -1, -36, 2, 1, '#5e2445');
      if (pulse > 0.7) px(ctx, 0, -36, 1, 1, MAGMA_DEEP);
      // Slow faint ash wisp rising from dormant crater
      const ashPhase = (s.time * 0.45) % 1;
      const ashY = Math.round(-39 - ashPhase * 8);
      const ashX = Math.round(Math.sin(s.time * 1.5) * 1.5);
      px(ctx, ashX, ashY, 2, 1, OBS_BASE);
      return;
    }

    // Compute >= 5: orbiting ember motes circling the caldera core
    if (compute >= 5) {
      const moteCount = compute >= 6 ? 3 : 2;
      for (let i = 0; i < moteCount; i++) {
        const ang = s.time * 2.6 + (i * Math.PI * 2) / moteCount;
        const mx = coreX + Math.round(Math.cos(ang) * 6);
        const my = coreY + Math.round(Math.sin(ang) * 2.5);
        px(ctx, mx, my, 1, 1, i === 0 ? LAVA_GOLD : MAGMA_PINK);
      }
    }

    // Compute === 6: erupting volcanic plasma flame spire above core (reaches y = -51)
    if (compute >= 6) {
      const crownH = 5 + (fastPulse > 0.5 ? 1 : 0);
      drawFlame(ctx, coreX, coreY - 3, crownH, s.time * 5.4, 1);
      // Flanking flame licks
      px(ctx, coreX - 2, coreY - 3 - Math.round(fastPulse), 1, 2, COLOR);
      px(ctx, coreX + 2, coreY - 3 - Math.round(1 - fastPulse), 1, 2, LAVA_ORANGE);
    }

    // Faceted Neon Caldera Core diamond (grows from 5x5 to 7x7 with compute)
    const bigCore = compute >= 4 || s.fire > 0.3;
    if (bigCore) {
      px(ctx, coreX - 1, coreY - 3, 3, 7, INK);
      px(ctx, coreX - 3, coreY - 1, 7, 3, INK);
      px(ctx, coreX - 2, coreY - 2, 5, 5, INK);

      px(ctx, coreX, coreY - 2, 1, 5, COLOR);
      px(ctx, coreX - 2, coreY, 5, 1, COLOR);
      px(ctx, coreX - 1, coreY - 1, 3, 3, LAVA_ORANGE);
      px(ctx, coreX - 1, coreY - 1, 2, 2, MAGMA_PINK);
      px(ctx, coreX, coreY, 1, 1, CORE_WHITE);
      if (compute >= 6 || s.fire > 0.2) {
        px(ctx, coreX - 1, coreY, 3, 1, CORE_WHITE);
        px(ctx, coreX, coreY - 1, 1, 3, CORE_WHITE);
      }
    } else {
      px(ctx, coreX - 1, coreY - 2, 3, 5, INK);
      px(ctx, coreX - 2, coreY - 1, 5, 3, INK);
      px(ctx, coreX, coreY - 1, 1, 3, COLOR);
      px(ctx, coreX - 1, coreY, 3, 1, MAGMA_PINK);
      px(ctx, coreX, coreY, 1, 1, CORE_WHITE);
    }

    // Crisp pixel starburst muzzle flash on fire
    if (s.fire > 0.2) {
      const ray = Math.min(6, Math.round(2 + s.fire * 4));
      px(ctx, coreX - ray, coreY, ray * 2 + 1, 1, MAGMA_PINK);
      px(ctx, coreX, coreY - ray, 1, ray * 2 + 1, MAGMA_PINK);
      const innerRay = Math.max(1, ray - 2);
      px(ctx, coreX - innerRay, coreY, innerRay * 2 + 1, 1, CORE_WHITE);
      px(ctx, coreX, coreY - innerRay, 1, innerRay * 2 + 1, CORE_WHITE);
      // Diagonal sparks
      const d = Math.max(2, Math.round(ray * 0.65));
      px(ctx, coreX - d, coreY - d, 1, 1, LAVA_GOLD);
      px(ctx, coreX + d, coreY - d, 1, 1, LAVA_GOLD);
      px(ctx, coreX - d, coreY + d, 1, 1, COLOR);
      px(ctx, coreX + d, coreY + d, 1, 1, COLOR);
    }

    // Deterministic rising volcanic embers drifting up from the crater (strictly y >= -51)
    const emberCount = compute >= 5 ? 5 : compute >= 2 ? 3 : 1;
    for (let i = 0; i < emberCount; i++) {
      const speed = 0.55 + (i % 3) * 0.18;
      const life = (s.time * speed + i * 0.37) % 1;
      const ex = Math.round(Math.sin(s.time * 2.1 + i * 2.4) * (4 + (i % 2) * 3));
      const ey = Math.round(-37 - life * 14);
      const col = life < 0.35 ? LAVA_GOLD : life < 0.7 ? COLOR : MAGMA_MID;
      if (ey >= -51 && ex >= -16 && ex <= 16) {
        px(ctx, ex, ey, 1, 1, col);
      }
    }

    // Additive caldera glow scaled by compute and fire (clamped strictly inside bounds)
    const maxGlowR = Math.max(1, Math.min(18 - Math.abs(coreX), coreY + 52));
    const glowR = Math.min(maxGlowR, 3 + compute + Math.round(s.fire * 4));
    const glowStrength = Math.min(1, 0.38 + compute * 0.08 + s.fire * 0.45);
    glow(ctx, coreX, coreY, glowR, COLOR, glowStrength);
    if (compute >= 3 || s.fire > 0.25) {
      glow(ctx, coreX, coreY, Math.max(2, Math.floor(glowR * 0.55)), LAVA_ORANGE, glowStrength * 0.65);
    }
  },

  drawSatellite(ctx, s) {
    const phase = s.time * (2.4 + rnd(s.seed, 1) * 0.8) + s.seed * Math.PI * 2;
    const pulse = 0.5 + 0.5 * Math.sin(phase);
    const orangeBias = rnd(s.seed, 2) > 0.5;
    const hiStone = s.selected ? mix(OBS_HI, MAGMA_PINK, 0.35) : OBS_HI;

    // Horned obsidian brazier pylon (x: -5..4, y: -11..1)
    sprite(
      ctx,
      SAT_ART,
      {
        K: INK,
        k: OBS_DEEP,
        d: OBS_DARK,
        b: OBS_BASE,
        l: OBS_LIT,
        h: hiStone,
        z: TRIM_DARK,
        R: s.fire > 0.2 ? MAGMA_PINK : TRIM_HI,
        m: mix(MAGMA_MID, COLOR, pulse * 0.4 + s.fire * 0.5),
        M: mix(COLOR, CORE_WHITE, pulse * 0.25 + s.fire * 0.6),
        o: mix(LAVA_ORANGE, LAVA_GOLD, pulse * 0.45 + s.fire * 0.5),
      },
      -5,
      -11,
    );

    // Floating brazier flame crystal cradled between the twin claws (y: -14..-9)
    const bob = Math.round(Math.sin(phase) * 0.8);
    const recoil = s.fire > 0.3 ? -1 : 0;
    const fy = -11 + bob + recoil;

    // Outer flame aura
    px(ctx, -2, fy - 1, 4, 3, orangeBias ? LAVA_ORANGE : COLOR);
    px(ctx, -1, fy - 2, 2, 5, COLOR);
    px(ctx, -1, fy - 1, 2, 2, s.fire > 0.3 ? CORE_WHITE : orangeBias ? LAVA_GOLD : MAGMA_PINK);
    px(ctx, 0, fy - 1, 1, 1, CORE_WHITE);

    // Flickering flame tip (strictly >= -15)
    const tipFlicker = rnd(s.seed, Math.floor(s.time * 6) + s.index) > 0.45 ? 1 : 0;
    px(ctx, -1 + (tipFlicker & 1), Math.max(-15, fy - 3 - tipFlicker), 1, 1, MAGMA_PINK);

    // Tiny rising ember spark (strictly inside y: -16..3)
    const sparkLife = (s.time * 0.7 + s.seed) % 1;
    const sy = Math.round(-12 - sparkLife * 4);
    const sx = Math.round(Math.sin(phase * 1.4) * 2);
    if (sy >= -16) {
      px(ctx, sx, sy, 1, 1, sparkLife < 0.5 ? LAVA_GOLD : COLOR);
    }

    // Muzzle flash cross when satellite fires
    if (s.fire > 0.25) {
      const topY = Math.max(-16, fy - 3);
      const botY = Math.min(3, fy + 3);
      px(ctx, -3, fy, 7, 1, CORE_WHITE);
      px(ctx, 0, topY, 1, botY - topY + 1, CORE_WHITE);
    }

    const satGlowR = Math.max(1, Math.min(3 + Math.round(s.fire * 2), fy + 16));
    glow(ctx, 0, fy, satGlowR, COLOR, 0.5 + s.fire * 0.45);
  },

  drawProp(ctx, s) {
    const flip = rnd(s.seed, 1) > 0.5;
    const variant = Math.floor(rnd(s.seed, 2) * 3) % 3;
    const phase = s.time * (1.8 + rnd(s.seed, 3) * 0.8) + s.seed * Math.PI * 2;
    const pulse = 0.5 + 0.5 * Math.sin(phase);

    const pal = {
      K: INK,
      k: OBS_DEEP,
      d: OBS_DARK,
      b: OBS_BASE,
      l: OBS_LIT,
      h: OBS_HI,
      v: MAGMA_DEEP,
      m: mix(MAGMA_MID, COLOR, pulse * 0.4),
      M: mix(COLOR, MAGMA_PINK, pulse * 0.45),
      p: MAGMA_PINK,
      o: mix(LAVA_ORANGE, LAVA_GOLD, pulse * 0.35),
      g: LAVA_GOLD,
      w: CORE_WHITE,
    };

    if (s.size === 0) {
      if (variant === 0) {
        // Jagged obsidian spire with pulsing lava vein (x: -6..5, y: -20..0)
        sprite(ctx, PROP_SPIRE, pal, -6, -20, flip);
        const emberLife = (s.time * 0.45 + s.seed) % 1;
        const ey = Math.round(-19 - emberLife * 6);
        const ex = Math.round(Math.sin(phase) * 2);
        if (ey >= -26) px(ctx, ex, ey, 1, 1, emberLife < 0.5 ? LAVA_GOLD : COLOR);
        if (pulse > 0.55) glow(ctx, 0, -12, 3, COLOR, 0.28);
      } else if (variant === 1) {
        // Volcanic fumarole chimney with rising ash smoke and ember (x: -7..6, y: -16..0)
        sprite(ctx, PROP_VENT, pal, -7, -16, flip);
        for (let i = 0; i < 2; i++) {
          const life = (s.time * 0.38 + s.seed + i * 0.5) % 1;
          const sy = Math.round(-17 - life * 8);
          const sx = Math.round(-1 + Math.sin(phase + i * 2) * 2);
          if (sy >= -25) {
            px(ctx, sx, sy, life < 0.5 ? 2 : 1, 1, life < 0.4 ? OBS_LIT : OBS_BASE);
          }
        }
        if (pulse > 0.65) {
          px(ctx, 0, -17, 1, 1, LAVA_GOLD);
          glow(ctx, 0, -15, 3, LAVA_ORANGE, 0.35);
        }
      } else {
        // Neon magma crystal cluster (x: -7..6, y: -18..0)
        sprite(ctx, PROP_CRYSTAL, pal, -7, -18, flip);
        if (pulse > 0.72) {
          px(ctx, flip ? -1 : 0, -19, 1, 1, CORE_WHITE);
        }
        glow(ctx, 0, -12, 4, COLOR, 0.3 + pulse * 0.2);
      }
      return;
    }

    if (s.size === 1) {
      if (variant === 0) {
        // Cracked basalt boulder (x: -5..4, y: -8..0)
        sprite(ctx, PROP_BOULDER, pal, -5, -8, flip);
      } else if (variant === 1) {
        // Bubbling mini lava mound (x: -5..4, y: -6..0)
        sprite(ctx, PROP_MOUND, pal, -5, -6, flip);
        const pop = (s.time * 0.65 + s.seed) % 1;
        if (pop < 0.45) {
          const bx = flip ? 1 : -1;
          const by = Math.round(-6 - pop * 6);
          px(ctx, bx, by, 1, 1, pop < 0.2 ? CORE_WHITE : LAVA_GOLD);
        }
        glow(ctx, 0, -5, 3, COLOR, 0.28 + pulse * 0.16);
      } else {
        // Mini neon crystal outcrop (x: -5..4, y: -9..0)
        sprite(ctx, PROP_SHARDS, pal, -5, -9, flip);
        if (pulse > 0.75) {
          px(ctx, flip ? 0 : -1, -9, 1, 1, CORE_WHITE);
        }
      }
      return;
    }

    // size === 2: small ground details (strictly inside x: -4..4, y: -4..1)
    if (variant === 0) {
      sprite(ctx, PROP_CRACK, pal, -3, -3, flip);
    } else if (variant === 1) {
      sprite(ctx, PROP_PEBBLES, pal, -3, -3, flip);
    } else {
      sprite(ctx, PROP_CINDER, pal, -2, -3, flip);
      if (pulse > 0.6) {
        px(ctx, 0, -4, 1, 1, pulse > 0.85 ? LAVA_GOLD : COLOR);
      }
    }
  },

  drawShot(ctx, s) {
    const { x0, y0, x1, y1, t } = s;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / dist;
    const ny = dx / dist;
    const arcLift = Math.min(9, dist * 0.12);

    // Quick volcanic muzzle flare at launch
    if (t < 0.25) {
      const k = 1 - t / 0.25;
      px(ctx, x0 - 1, y0 - 1, 3, 3, MAGMA_PINK);
      px(ctx, x0, y0, 1, 1, CORE_WHITE);
      glow(ctx, x0, y0, 3 + Math.round(k * 3), COLOR, k * 0.7);
    }

    // Projectile reaches target at t = 0.76, then ignites into a searing wildfire burst
    const flightT = Math.min(1, t / 0.76);

    if (t < 0.84) {
      // Fiery molten-magenta comet trail behind the bolt
      const trailSteps = 6;
      for (let i = trailSteps; i >= 1; i--) {
        const pt = Math.max(0, flightT - i * 0.055);
        const tx = x0 + dx * pt;
        const ty = y0 + dy * pt - Math.sin(pt * Math.PI) * arcLift;
        const wobble = Math.sin(pt * 24 + i * 1.9 + x0) * (i * 0.28);
        const rx = Math.round(tx + nx * wobble);
        const ry = Math.round(ty + ny * wobble);
        const col =
          i <= 2 ? COLOR : i <= 4 ? LAVA_ORANGE : MAGMA_DEEP;
        const sz = i <= 2 ? 2 : 1;
        px(ctx, rx - (sz >> 1), ry - (sz >> 1), sz, sz, col);
      }

      // Blazing magma-plasma bolt head
      const hx = Math.round(x0 + dx * flightT);
      const hy = Math.round(y0 + dy * flightT - Math.sin(flightT * Math.PI) * arcLift);
      px(ctx, hx - 2, hy - 1, 5, 3, INK);
      px(ctx, hx - 1, hy - 2, 3, 5, INK);
      px(ctx, hx - 1, hy - 1, 3, 3, COLOR);
      px(ctx, hx, hy - 1, 1, 3, LAVA_GOLD);
      px(ctx, hx - 1, hy, 3, 1, MAGMA_PINK);
      px(ctx, hx, hy, 1, 1, CORE_WHITE);
      glow(ctx, hx, hy, 5, COLOR, 0.8);
      glow(ctx, hx, hy, 3, LAVA_ORANGE, 0.55);
    }

    // Impact ignition: expanding searing ring and wildfire ember sparks
    if (t >= 0.7) {
      const bt = Math.min(1, (t - 0.7) / 0.3);
      const fade = 1 - bt;
      const rad = Math.round(2 + bt * 6);

      // Chunky 8-point searing ember burst around target
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + bt * 0.35;
        const sx = Math.round(x1 + Math.cos(ang) * rad);
        const sy = Math.round(y1 + Math.sin(ang) * rad * 0.85);
        const col = i % 2 === 0 ? COLOR : LAVA_GOLD;
        px(ctx, sx, sy, 1, 1, fade > 0.55 ? CORE_WHITE : col);
      }

      // Rising lick of burn flame right on the struck foe
      if (fade > 0.2) {
        px(ctx, x1 - 1, y1 - 1 - Math.round(bt * 3), 2, 2, LAVA_ORANGE);
        px(ctx, x1, y1 - 2 - Math.round(bt * 4), 1, 2, MAGMA_PINK);
      }

      glow(ctx, x1, y1, 3 + Math.round(bt * 5), COLOR, fade * 0.85);
      glow(ctx, x1, y1, 2 + Math.round(bt * 3), LAVA_ORANGE, fade * 0.6);
    }
  },
};

export default territory;
