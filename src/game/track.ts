import type { BoostPadDef, CheckpointDef, CoinDef, ObstacleBox, RoadTileDef } from './types';

/* ------------------------------------------------------------------ */
/*  City Circuit Grid — snapped directly to City Scene road tiles     */
/* ------------------------------------------------------------------ */
export const GRID_ORIGIN_X = -7.84;
export const GRID_ORIGIN_Z = 4.03;
export const TILE_STEP = 4.08;
export const TILE_SCALE = 204.2; // 0.02 * 204.2 = 4.084m (tiny overlap eliminates seams)
export const ROAD_BASE_Y = -0.27;
export const ROAD_TOP_Y = -0.12; // matches City Scene road asphalt top (-0.27 + 0.149)

export const GX_MIN = -4;
export const GX_MAX = 7;
export const GZ_MIN = -7;
export const GZ_MAX = 4;

export const TOTAL_LAPS = 3;

export const gridX = (gx: number) => GRID_ORIGIN_X + gx * TILE_STEP;
export const gridZ = (gz: number) => GRID_ORIGIN_Z + gz * TILE_STEP;

export const WORLD_MIN_X = gridX(GX_MIN) - TILE_STEP * 0.52;
export const WORLD_MAX_X = gridX(GX_MAX) + TILE_STEP * 0.52;
export const WORLD_MIN_Z = gridZ(GZ_MIN) - TILE_STEP * 0.52;
export const WORLD_MAX_Z = gridZ(GZ_MAX) + TILE_STEP * 0.52;

// Start line on the wide South Straightaway, facing East (+X -> yaw = -PI/2).
export const START_POS = {
  x: gridX(1),
  z: gridZ(GZ_MAX),
  yaw: -Math.PI / 2,
};

/* Build modular Road Bits tiles forming the outer loop + downtown connectors. */
export function buildRoadTiles(): RoadTileDef[] {
  const tiles: RoadTileDef[] = [];
  const add = (
    gx: number,
    gz: number,
    mesh: RoadTileDef['mesh'],
    rotY = 0,
  ) => {
    tiles.push({
      id: `${gx}_${gz}`,
      mesh,
      gx,
      gz,
      x: gridX(gx),
      z: gridZ(gz),
      rotY,
    });
  };

  // 4 sweeping curved outer corners
  add(GX_MIN, GZ_MAX, 'road_corner_curved', Math.PI / 2);  // SW: N + E
  add(GX_MAX, GZ_MAX, 'road_corner_curved', Math.PI);      // SE: W + N
  add(GX_MAX, GZ_MIN, 'road_corner_curved', -Math.PI / 2); // NE: S + W
  add(GX_MIN, GZ_MIN, 'road_corner_curved', 0);            // NW: E + S

  // South straight (Start/Finish) & North straight
  for (let gx = GX_MIN + 1; gx <= GX_MAX - 1; gx++) {
    // South: clean road_straight under Start/Finish gantry, crosswalk at gx = -1
    const southTile = gx === -1 ? 'road_straight_crossing' : 'road_straight';
    add(gx, GZ_MAX, southTile, Math.PI / 2);
    // North: T-split at gx = 0 connects straight down into City Scene west avenue
    add(gx, GZ_MIN, gx === 0 ? 'road_tsplit' : 'road_straight', gx === 0 ? -Math.PI / 2 : Math.PI / 2);
  }

  // West straight & East straight
  for (let gz = GZ_MIN + 1; gz <= GZ_MAX - 1; gz++) {
    // West: T-split at gz = 0 connects into City Scene south street
    add(GX_MIN, gz, gz === 0 ? 'road_tsplit' : 'road_straight', 0);
    // East: T-splits at gz = 0 and gz = -4 connect into both City Scene E-W streets
    if (gz === 0 || gz === -4) {
      add(GX_MAX, gz, 'road_tsplit', Math.PI);
    } else {
      add(GX_MAX, gz, 'road_straight', 0);
    }
  }

  // Connectors bridging outer loop straight into City Scene's existing open road ends:
  // West connector on gz = 0 (bridges gx=-4 to City Scene road_straight.011 at gx=-1)
  add(-3, 0, 'road_straight', Math.PI / 2);
  add(-2, 0, 'road_straight', Math.PI / 2);

  // East connector on gz = 0 (bridges City Scene road_straight.006 at gx=4 to gx=7)
  add(5, 0, 'road_straight', Math.PI / 2);
  add(6, 0, 'road_straight', Math.PI / 2);

  // East connector on gz = -4 (bridges City Scene road_straight.010 at gx=4 to gx=7)
  add(5, -4, 'road_straight', Math.PI / 2);
  add(6, -4, 'road_straight', Math.PI / 2);

  // North connector on gx = 0 (bridges City Scene road_straight.012 at gz=-5 to gz=-7)
  add(0, -6, 'road_straight', 0);

  return tiles;
}

export const ROAD_TILES = buildRoadTiles();

/* 8 racing checkpoints in CCW order around the outer boulevard loop. */
export const CHECKPOINTS: CheckpointDef[] = [
  // 0: Start / Finish (also lap completion gate)
  { index: 0, x: gridX(1), z: gridZ(GZ_MAX), rotY: Math.PI / 2, halfWidth: 2.35 },
  // 1: South-East approach
  { index: 1, x: gridX(5), z: gridZ(GZ_MAX), rotY: Math.PI / 2, halfWidth: 2.35 },
  // 2: East Straight south
  { index: 2, x: gridX(GX_MAX), z: gridZ(1), rotY: 0, halfWidth: 2.35 },
  // 3: East Straight north
  { index: 3, x: gridX(GX_MAX), z: gridZ(-4), rotY: 0, halfWidth: 2.35 },
  // 4: North Straight east
  { index: 4, x: gridX(4), z: gridZ(GZ_MIN), rotY: Math.PI / 2, halfWidth: 2.35 },
  // 5: North Straight west
  { index: 5, x: gridX(-1), z: gridZ(GZ_MIN), rotY: Math.PI / 2, halfWidth: 2.35 },
  // 6: West Straight north
  { index: 6, x: gridX(GX_MIN), z: gridZ(-4), rotY: 0, halfWidth: 2.35 },
  // 7: West Straight south
  { index: 7, x: gridX(GX_MIN), z: gridZ(1), rotY: 0, halfWidth: 2.35 },
];

/* Expected travel unit vector after each checkpoint (for wrong-way detection). */
export const CHECKPOINT_DIRS: Array<[number, number]> = [
  [1, 0],
  [1, 0],
  [0, -1],
  [0, -1],
  [-1, 0],
  [-1, 0],
  [0, 1],
  [0, 1],
];

/* Glowing Nitro Boost Pads placed along the 4 straightaways. */
export const BOOST_PADS: BoostPadDef[] = [
  { id: 0, x: gridX(3.5), z: gridZ(GZ_MAX), rotY: Math.PI / 2, dirX: 1, dirZ: 0 },
  { id: 1, x: gridX(GX_MAX), z: gridZ(-1.5), rotY: Math.PI, dirX: 0, dirZ: -1 },
  { id: 2, x: gridX(1.5), z: gridZ(GZ_MIN), rotY: -Math.PI / 2, dirX: -1, dirZ: 0 },
  { id: 3, x: gridX(GX_MIN), z: gridZ(-1.5), rotY: 0, dirX: 0, dirZ: 1 },
];

/* Collectible golden coins lining the circuit + bonus downtown coins. */
function buildCoins(): CoinDef[] {
  const list: CoinDef[] = [];
  let id = 0;
  const push = (x: number, z: number) => list.push({ id: id++, x, z });

  // South straight
  [-2, 0, 2.5, 4.5, 6].forEach((gx) => push(gridX(gx), gridZ(GZ_MAX)));
  // East straight
  [2.5, 0.5, -2.5, -5.2].forEach((gz) => push(gridX(GX_MAX), gridZ(gz)));
  // North straight
  [5.5, 3, 0.5, -2].forEach((gx) => push(gridX(gx), gridZ(GZ_MIN)));
  // West straight
  [-5.2, -2.8, -0.2, 2.2].forEach((gz) => push(gridX(GX_MIN), gridZ(gz)));

  // Downtown bonus coins along the clear road connectors
  push(gridX(-2.5), gridZ(0));
  push(gridX(5.5), gridZ(0));
  push(gridX(5.5), gridZ(-4));
  push(gridX(0), gridZ(-6));

  return list;
}

export const COINS: CoinDef[] = buildCoins();

/* World outer guardrails + inner decorative buildings safety boxes. */
export function buildOuterBoundaryBoxes(): ObstacleBox[] {
  const t = 1.2;
  return [
    {
      id: 'wall-north',
      minX: WORLD_MIN_X - t,
      maxX: WORLD_MAX_X + t,
      minZ: WORLD_MIN_Z - t,
      maxZ: WORLD_MIN_Z,
      kind: 'boundary',
    },
    {
      id: 'wall-south',
      minX: WORLD_MIN_X - t,
      maxX: WORLD_MAX_X + t,
      minZ: WORLD_MAX_Z,
      maxZ: WORLD_MAX_Z + t,
      kind: 'boundary',
    },
    {
      id: 'wall-west',
      minX: WORLD_MIN_X - t,
      maxX: WORLD_MIN_X,
      minZ: WORLD_MIN_Z - t,
      maxZ: WORLD_MAX_Z + t,
      kind: 'boundary',
    },
    {
      id: 'wall-east',
      minX: WORLD_MAX_X,
      maxX: WORLD_MAX_X + t,
      minZ: WORLD_MIN_Z - t,
      maxZ: WORLD_MAX_Z + t,
      kind: 'boundary',
    },
  ];
}

export const OUTER_WALLS = buildOuterBoundaryBoxes();

/* Streetlamps placed cleanly outside the road curbs along the boulevard. */
export interface LampDef {
  x: number;
  z: number;
  rotY: number;
}

export const STREET_LAMPS: LampDef[] = [
  // South outer curb (kept well clear of the Start/Finish gantry at gx = 1)
  ...[-2.5, -0.8, 3.2, 5.5].map((gx) => ({ x: gridX(gx), z: gridZ(GZ_MAX) + 2.65, rotY: Math.PI })),
  // North outer curb
  ...[-2.5, 0.5, 3.5, 5.5].map((gx) => ({ x: gridX(gx), z: gridZ(GZ_MIN) - 2.65, rotY: 0 })),
  // West outer curb
  ...[-5.5, -2.5, 1.5].map((gz) => ({ x: gridX(GX_MIN) - 2.65, z: gridZ(gz), rotY: Math.PI / 2 })),
  // East outer curb
  ...[-5.5, -2.5, 1.5].map((gz) => ({ x: gridX(GX_MAX) + 2.65, z: gridZ(gz), rotY: -Math.PI / 2 })),
];

/* Stylized outer background buildings framing the horizon outside the circuit. */
export interface SceneryBuildingDef {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
}

export const OUTER_BUILDINGS: SceneryBuildingDef[] = [
  // North row
  { x: -28, z: -34, w: 7, h: 11, d: 6, color: '#d47f6a' },
  { x: -18, z: -35, w: 8, h: 15, d: 7, color: '#6b94c4' },
  { x: -7, z: -34, w: 6, h: 9, d: 6, color: '#e2bd7e' },
  { x: 4, z: -36, w: 9, h: 18, d: 8, color: '#8ba4bc' },
  { x: 16, z: -34, w: 8, h: 12, d: 7, color: '#d98f70' },
  { x: 27, z: -34, w: 7, h: 14, d: 6, color: '#7ea89b' },
  // South row
  { x: -26, z: 31, w: 8, h: 10, d: 7, color: '#8da9c4' },
  { x: -14, z: 32, w: 7, h: 14, d: 6, color: '#e0b37a' },
  { x: -2, z: 33, w: 9, h: 12, d: 7, color: '#c97e74' },
  { x: 11, z: 31, w: 8, h: 16, d: 7, color: '#7d9db8' },
  { x: 24, z: 32, w: 7, h: 11, d: 6, color: '#9ab6a0' },
  // West row
  { x: -35, z: -20, w: 7, h: 14, d: 8, color: '#87a3b8' },
  { x: -34, z: -8, w: 8, h: 10, d: 7, color: '#dc9975' },
  { x: -35, z: 5, w: 7, h: 16, d: 8, color: '#e3c485' },
  { x: -34, z: 17, w: 8, h: 11, d: 7, color: '#84b0a2' },
  // East row
  { x: 31, z: -20, w: 8, h: 15, d: 7, color: '#d28974' },
  { x: 32, z: -8, w: 7, h: 12, d: 8, color: '#7d9ebe' },
  { x: 31, z: 5, w: 8, h: 17, d: 7, color: '#e4be82' },
  { x: 32, z: 17, w: 7, h: 10, d: 8, color: '#8da6bd' },
];

/* Trees framing outer corners and park strips (clear of all roads & downtown). */
export const OUTER_TREES: Array<[number, number, number]> = [
  [-28, -28, 1.1], [-28, 24, 1.0], [26, -28, 1.2], [26, 24, 1.05],
  [-12, 26.5, 0.9], [0, 26.5, 1.0], [12, 26.5, 0.95], [20, 26.5, 0.9],
  [-16, -29.5, 1.0], [-4, -29.5, 0.9], [8, -29.5, 1.1], [19, -29.5, 0.95],
  [-28.5, -14, 0.95], [-28.5, -1, 1.05], [-28.5, 12, 0.9],
  [25.5, -14, 1.0], [25.5, -1, 0.9], [25.5, 12, 1.05],
  // Inner median lawn accents between downtown and outer boulevard
  [-19, 12.5, 0.85], [14.5, 13.5, 0.95], [14.5, -19.5, 0.85], [-19, -19.5, 0.9],
];

/* Reset car to nearest outer boulevard safe spot if player hits R. */
export function findNearestRespawn(x: number, z: number): { x: number; z: number; yaw: number } {
  const candidates = [
    { x, z: gridZ(GZ_MAX), yaw: -Math.PI / 2, clampX: [gridX(GX_MIN + 1), gridX(GX_MAX - 1)] },
    { x, z: gridZ(GZ_MIN), yaw: Math.PI / 2, clampX: [gridX(GX_MIN + 1), gridX(GX_MAX - 1)] },
    { x: gridX(GX_MAX), z, yaw: 0, clampZ: [gridZ(GZ_MIN + 1), gridZ(GZ_MAX - 1)] },
    { x: gridX(GX_MIN), z, yaw: Math.PI, clampZ: [gridZ(GZ_MIN + 1), gridZ(GZ_MAX - 1)] },
  ];

  let best = { x: START_POS.x, z: START_POS.z, yaw: START_POS.yaw, d2: Infinity };
  for (const c of candidates) {
    const cx = c.clampX ? Math.min(Math.max(c.x, c.clampX[0]), c.clampX[1]) : c.x;
    const cz = c.clampZ ? Math.min(Math.max(c.z, c.clampZ[0]), c.clampZ[1]) : c.z;
    const d2 = (x - cx) ** 2 + (z - cz) ** 2;
    if (d2 < best.d2) best = { x: cx, z: cz, yaw: c.yaw, d2 };
  }
  return { x: best.x, z: best.z, yaw: best.yaw };
}

export function formatTime(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = clamped / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((clamped % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}
