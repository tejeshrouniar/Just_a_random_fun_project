import { CHECKPOINTS, COINS, ROAD_TILES, WORLD_MAX_X, WORLD_MAX_Z, WORLD_MIN_X, WORLD_MIN_Z, gridX, gridZ } from './track';
import type { GameMode, HudTelemetry } from './types';

interface MinimapProps {
  hud: HudTelemetry;
  mode: GameMode;
}

const PAD = 3;
const MIN_X = WORLD_MIN_X - PAD;
const MAX_X = WORLD_MAX_X + PAD;
const MIN_Z = WORLD_MIN_Z - PAD;
const MAX_Z = WORLD_MAX_Z + PAD;
const W = 136;
const H = 136;

const mapX = (x: number) => ((x - MIN_X) / (MAX_X - MIN_X)) * W;
const mapZ = (z: number) => ((z - MIN_Z) / (MAX_Z - MIN_Z)) * H;

export function Minimap({ hud, mode }: MinimapProps) {
  const collectedSet = new Set(hud.collectedCoinIds);
  const carMX = mapX(hud.carX);
  const carMZ = mapZ(hud.carZ);
  // Car forward is (-sin(yaw), -cos(yaw)); map to SVG rotation (0 deg = up/-Z)
  const headingDeg = (-hud.carYaw * 180) / Math.PI;
  const activeIdx = hud.checkpoint === CHECKPOINTS.length ? 0 : hud.checkpoint;
  const activeGate = CHECKPOINTS[activeIdx];

  return (
    <div className="minimap" aria-label="City minimap">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <rect x="0" y="0" width={W} height={H} rx="12" fill="rgba(10, 15, 28, 0.72)" />

        {/* City Scene inner roads */}
        <line
          x1={mapX(gridX(-1))}
          y1={mapZ(gridZ(0))}
          x2={mapX(gridX(4))}
          y2={mapZ(gridZ(0))}
          stroke="rgba(148, 163, 184, 0.55)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <line
          x1={mapX(gridX(0))}
          y1={mapZ(gridZ(-4))}
          x2={mapX(gridX(4))}
          y2={mapZ(gridZ(-4))}
          stroke="rgba(148, 163, 184, 0.55)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <line
          x1={mapX(gridX(0))}
          y1={mapZ(gridZ(0))}
          x2={mapX(gridX(0))}
          y2={mapZ(gridZ(-5))}
          stroke="rgba(148, 163, 184, 0.55)"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Modular outer boulevard + connectors */}
        {ROAD_TILES.map((t) => (
          <rect
            key={t.id}
            x={mapX(t.x) - 5.2}
            y={mapZ(t.z) - 5.2}
            width={10.4}
            height={10.4}
            rx={2}
            fill="rgba(226, 232, 240, 0.72)"
          />
        ))}

        {/* Remaining coins */}
        {COINS.map((c) =>
          collectedSet.has(c.id) ? null : (
            <circle key={c.id} cx={mapX(c.x)} cy={mapZ(c.z)} r={2.0} fill="#facc15" />
          ),
        )}

        {/* Active checkpoint beacon */}
        {mode === 'race' && activeGate && (
          <circle
            cx={mapX(activeGate.x)}
            cy={mapZ(activeGate.z)}
            r={5.2}
            fill="none"
            stroke={activeGate.index === 0 ? '#facc15' : '#22d3ee'}
            strokeWidth="2.2"
          />
        )}

        {/* Player car directional arrow */}
        <g transform={`translate(${carMX}, ${carMZ}) rotate(${headingDeg})`}>
          <polygon points="0,-6.5 4.8,5.2 0,2.8 -4.8,5.2" fill="#ef4444" stroke="#ffffff" strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  );
}
