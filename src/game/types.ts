export type GameMode = 'race' | 'roam';
export type GamePhase = 'title' | 'countdown' | 'playing' | 'paused' | 'finished';
export type CameraMode = 'chase' | 'hood' | 'top';

export interface ObstacleBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  kind: 'building' | 'vehicle' | 'prop' | 'boundary';
}

export interface RoadTileDef {
  id: string;
  mesh:
    | 'road_straight'
    | 'road_straight_crossing'
    | 'road_corner'
    | 'road_corner_curved'
    | 'road_tsplit'
    | 'road_junction';
  x: number;
  z: number;
  rotY: number;
  gx: number;
  gz: number;
}

export interface CheckpointDef {
  index: number;
  x: number;
  z: number;
  rotY: number; // orientation of gate arch (faces perpendicular to road)
  halfWidth: number;
}

export interface CoinDef {
  id: number;
  x: number;
  z: number;
}

export interface BoostPadDef {
  id: number;
  x: number;
  z: number;
  rotY: number; // travel direction angle
  dirX: number;
  dirZ: number;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  boost: boolean;
}

export interface HudTelemetry {
  speedKmh: number;
  gear: string;
  boost: number; // 0..100
  isDrifting: boolean;
  isBoosting: boolean;
  lap: number;
  totalLaps: number;
  checkpoint: number;
  totalCheckpoints: number;
  elapsedMs: number;
  currentLapMs: number;
  bestLapMs: number | null;
  bestRaceMs: number | null;
  coins: number;
  totalCoins: number;
  carX: number;
  carZ: number;
  carYaw: number;
  wrongWay: boolean;
  countdownValue: number;
  collectedCoinIds: number[];
}

export interface RaceResult {
  totalMs: number;
  bestLapMs: number;
  lapTimesMs: number[];
  coins: number;
  totalCoins: number;
  isNewRecord: boolean;
  medal: 'Gold' | 'Silver' | 'Bronze';
}
