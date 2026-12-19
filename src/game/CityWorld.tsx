import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ObstacleBox, RoadTileDef } from './types';
import {
  BOOST_PADS,
  CHECKPOINTS,
  COINS,
  OUTER_BUILDINGS,
  OUTER_TREES,
  OUTER_WALLS,
  ROAD_BASE_Y,
  ROAD_TILES,
  ROAD_TOP_Y,
  STREET_LAMPS,
  TILE_SCALE,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
} from './track';

interface CityWorldProps {
  cityGltf: THREE.Group;
  roadBitsGltf: THREE.Group;
  onObstaclesReady: (boxes: ObstacleBox[]) => void;
  activeCheckpoint: number;
  showRaceGates: boolean;
  collectedCoinsRef: React.MutableRefObject<Set<number>>;
}

const SKIP_COLLIDER_PREFIXES = [
  'road_',
  'Cube',
  'Plane',
  'Debris_',
  'CenterPiece',
  'box_A',
  'model.',
  'group',
  'Cylinder',
  'Bussy',
  'Casual_',
  'Formad_',
  'Formal_',
  'Adventurer_',
  'BaseHuman',
  'Backpack',
  'Bike',
  'TrafficLight',
];

function classifyObstacle(name: string): ObstacleBox['kind'] {
  const lower = name.toLowerCase();
  if (lower.includes('building') || lower.includes('brownbuilding')) return 'building';
  if (
    lower.includes('bus') ||
    lower.includes('van') ||
    lower.includes('car') ||
    lower.includes('pickup') ||
    lower.includes('cop_')
  ) {
    return 'vehicle';
  }
  return 'prop';
}

function createCheckeredTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const size = 24;
  for (let y = 0; y < c.height; y += size) {
    for (let x = 0; x < c.width; x += size) {
      ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? '#ffffff' : '#111827';
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, 0, c.width, 8);
  ctx.fillRect(0, c.height - 8, c.width, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createBoostChevronTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#082f49';
  ctx.fillRect(0, 0, c.width, c.height);

  for (let i = 0; i < 4; i++) {
    const y = i * 64 + 12;
    ctx.strokeStyle = i % 2 === 0 ? '#22d3ee' : '#67e8f9';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Point DOWN in canvas (= -Y local), paired with offset scroll and rotZ for travel direction.
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(64, y + 36);
    ctx.lineTo(106, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createWindowTexture(baseHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 192);

  // Subtle horizontal floor bands
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 192; y += 32) {
    ctx.fillRect(0, y, 128, 3);
  }

  // Crisp lit & reflective daytime windows
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 12 + col * 28;
      const wy = 14 + row * 34;
      const bright = (row * 3 + col * 5) % 4 === 0;
      ctx.fillStyle = bright ? '#e0f2fe' : '#26384f';
      ctx.fillRect(wx, wy, 18, 22);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(wx + 2, wy + 2, 6, 18);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSkyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#2b6cb0');
  grad.addColorStop(0.38, '#6fb6f5');
  grad.addColorStop(0.68, '#d5ecff');
  grad.addColorStop(0.86, '#fde6c4');
  grad.addColorStop(1.0, '#e8cfa9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadLineTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(128, 0, 128, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(16, 1);
  return tex;
}

export function CityWorld({
  cityGltf,
  roadBitsGltf,
  onObstaclesReady,
  activeCheckpoint,
  showRaceGates,
  collectedCoinsRef,
}: CityWorldProps) {
  const coinRefs = useRef<Array<THREE.Group | null>>([]);
  const gatePulseRef = useRef<THREE.Mesh | null>(null);

  const checkerTex = useMemo(() => createCheckeredTexture(), []);
  const boostTex = useMemo(() => createBoostChevronTexture(), []);
  const skyTex = useMemo(() => createSkyTexture(), []);
  const barrierTex = useMemo(() => createRoadLineTexture(), []);
  const buildingTexMap = useMemo(() => {
    const map: Record<string, THREE.CanvasTexture> = {};
    for (const b of OUTER_BUILDINGS) {
      if (!map[b.color]) map[b.color] = createWindowTexture(b.color);
    }
    return map;
  }, []);

  useEffect(() => {
    return () => {
      checkerTex.dispose();
      boostTex.dispose();
      skyTex.dispose();
      barrierTex.dispose();
      Object.values(buildingTexMap).forEach((t) => t.dispose());
    };
  }, [checkerTex, boostTex, skyTex, barrierTex, buildingTexMap]);

  // Configure city scene shadows and extract accurate collision AABBs once.
  const cityClone = useMemo(() => {
    const clone = cityGltf.clone(true);
    clone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const name = obj.name || '';
      const isFlatGround =
        name.startsWith('road_') || name.startsWith('Cube') || name.startsWith('Plane');
      obj.castShadow = !isFlatGround;
      obj.receiveShadow = true;
    });
    return clone;
  }, [cityGltf]);

  useEffect(() => {
    cityClone.updateMatrixWorld(true);
    const extracted: ObstacleBox[] = [...OUTER_WALLS];
    const box = new THREE.Box3();
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();

    cityClone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const name = obj.name || '';
      if (!name || SKIP_COLLIDER_PREFIXES.some((p) => name.startsWith(p))) return;

      box.setFromObject(obj);
      box.getSize(size);
      box.getCenter(center);

      // Ignore tiny ground props, overhead signs, or flat decals.
      if (box.min.y > 0.75) return;
      if (size.y < 0.25) return;
      if (Math.max(size.x, size.z) < 0.32) return;

      // Slightly tighten large boxes so visual brushes feel fair.
      const pad = name.toLowerCase().includes('tree') ? -0.35 : -0.06;
      const minX = box.min.x - pad;
      const maxX = box.max.x + pad;
      const minZ = box.min.z - pad;
      const maxZ = box.max.z + pad;
      if (maxX <= minX || maxZ <= minZ) return;

      extracted.push({
        id: name,
        minX,
        maxX,
        minZ,
        maxZ,
        kind: classifyObstacle(name),
      });
    });

    // Also add slight curb collision boxes around outer stylized props (none inside roads).
    onObstaclesReady(extracted);
  }, [cityClone, onObstaclesReady]);

  // Extract modular road tile prototypes from KayKit Road Bits GLB.
  const roadPrototypes = useMemo(() => {
    const map: Partial<Record<RoadTileDef['mesh'], { geo: THREE.BufferGeometry; mat: THREE.Material }>> = {};
    roadBitsGltf.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const key = obj.name as RoadTileDef['mesh'];
      if (
        key === 'road_straight' ||
        key === 'road_straight_crossing' ||
        key === 'road_corner' ||
        key === 'road_corner_curved' ||
        key === 'road_tsplit' ||
        key === 'road_junction'
      ) {
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        map[key] = { geo: obj.geometry, mat };
      }
    });
    return map;
  }, [roadBitsGltf]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Scroll boost pad chevrons in forward direction
    boostTex.offset.y += delta * 1.9;

    // Spin & bob uncollected gold coins
    for (let i = 0; i < COINS.length; i++) {
      const grp = coinRefs.current[i];
      if (!grp) continue;
      const collected = collectedCoinsRef.current.has(COINS[i].id);
      grp.visible = !collected;
      if (!collected) {
        grp.rotation.y = t * 2.4 + i * 0.5;
        grp.position.y = ROAD_TOP_Y + 0.52 + Math.sin(t * 3.1 + i * 0.7) * 0.1;
      }
    }

    if (gatePulseRef.current) {
      const mat = gatePulseRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.22 + Math.sin(t * 4.5) * 0.1;
    }
  });

  const startGate = CHECKPOINTS[0];
  const worldW = WORLD_MAX_X - WORLD_MIN_X;
  const worldD = WORLD_MAX_Z - WORLD_MIN_Z;
  const worldCX = (WORLD_MIN_X + WORLD_MAX_X) * 0.5;
  const worldCZ = (WORLD_MIN_Z + WORLD_MAX_Z) * 0.5;
  const activeGate = CHECKPOINTS[activeCheckpoint];

  return (
    <group>
      {/* Daylight sky dome */}
      <mesh scale={[240, 240, 240]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} depthWrite={false} />
      </mesh>

      {/* Lush city park ground extending past the fog horizon */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.295, 0]} receiveShadow>
        <planeGeometry args={[420, 420]} />
        <meshStandardMaterial color="#6ea858" roughness={0.96} metalness={0} />
      </mesh>

      {/* Original J-Toastie City Scene downtown centerpiece */}
      <primitive object={cityClone} />

      {/* Modular KayKit Road Bits grand boulevard loop & downtown connectors */}
      <group>
        {ROAD_TILES.map((tile) => {
          const proto = roadPrototypes[tile.mesh];
          if (!proto) return null;
          return (
            <group key={tile.id} position={[tile.x, ROAD_BASE_Y, tile.z]} rotation={[0, tile.rotY, 0]}>
              <mesh
                geometry={proto.geo}
                material={proto.mat}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={TILE_SCALE}
                receiveShadow
              />
            </group>
          );
        })}
      </group>

      {/* Outer perimeter red-and-white racing guardrails */}
      <group>
        {/* North */}
        <mesh position={[worldCX, ROAD_TOP_Y + 0.24, WORLD_MIN_Z - 0.18]} receiveShadow castShadow>
          <boxGeometry args={[worldW + 0.6, 0.48, 0.36]} />
          <meshStandardMaterial map={barrierTex} roughness={0.65} />
        </mesh>
        {/* South */}
        <mesh position={[worldCX, ROAD_TOP_Y + 0.24, WORLD_MAX_Z + 0.18]} receiveShadow castShadow>
          <boxGeometry args={[worldW + 0.6, 0.48, 0.36]} />
          <meshStandardMaterial map={barrierTex} roughness={0.65} />
        </mesh>
        {/* West */}
        <mesh
          position={[WORLD_MIN_X - 0.18, ROAD_TOP_Y + 0.24, worldCZ]}
          rotation={[0, Math.PI / 2, 0]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[worldD + 0.6, 0.48, 0.36]} />
          <meshStandardMaterial map={barrierTex} roughness={0.65} />
        </mesh>
        {/* East */}
        <mesh
          position={[WORLD_MAX_X + 0.18, ROAD_TOP_Y + 0.24, worldCZ]}
          rotation={[0, Math.PI / 2, 0]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[worldD + 0.6, 0.48, 0.36]} />
          <meshStandardMaterial map={barrierTex} roughness={0.65} />
        </mesh>
      </group>

      {/* Checkered Start / Finish gantry arch */}
      <group position={[startGate.x, ROAD_TOP_Y, startGate.z]} rotation={[0, startGate.rotY, 0]}>
        <mesh position={[-2.0, 1.85, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 3.7, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[2.0, 1.85, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 3.7, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 3.45, 0]} castShadow>
          <boxGeometry args={[4.4, 0.8, 0.28]} />
          <meshStandardMaterial map={checkerTex} roughness={0.4} />
        </mesh>
        {/* Checkered strip flush on road surface */}
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[2.5, 0.72]} />
          <meshStandardMaterial map={checkerTex} roughness={0.8} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      </group>

      {/* Active glowing checkpoint gate (Race mode) */}
      {showRaceGates && activeGate && (
        <group position={[activeGate.x, ROAD_TOP_Y, activeGate.z]} rotation={[0, activeGate.rotY, 0]}>
          <mesh position={[-1.95, 1.5, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 3.0, 10]} />
            <meshStandardMaterial
              color={activeGate.index === 0 ? '#facc15' : '#22d3ee'}
              emissive={activeGate.index === 0 ? '#eab308' : '#06b6d4'}
              emissiveIntensity={1.4}
            />
          </mesh>
          <mesh position={[1.95, 1.5, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 3.0, 10]} />
            <meshStandardMaterial
              color={activeGate.index === 0 ? '#facc15' : '#22d3ee'}
              emissive={activeGate.index === 0 ? '#eab308' : '#06b6d4'}
              emissiveIntensity={1.4}
            />
          </mesh>
          <mesh ref={gatePulseRef} position={[0, 1.45, 0]}>
            <boxGeometry args={[3.8, 2.7, 0.08]} />
            <meshBasicMaterial
              color={activeGate.index === 0 ? '#facc15' : '#22d3ee'}
              transparent
              opacity={0.22}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Animated Nitro Boost Pads */}
      {BOOST_PADS.map((pad) => (
        <mesh
          key={`boost-${pad.id}`}
          position={[pad.x, ROAD_TOP_Y + 0.018, pad.z]}
          rotation={[-Math.PI / 2, 0, pad.rotY]}
        >
          <planeGeometry args={[1.65, 3.1]} />
          <meshBasicMaterial
            map={boostTex}
            transparent
            opacity={0.94}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      ))}

      {/* Collectible Golden Coins */}
      {COINS.map((coin, i) => (
        <group
          key={`coin-${coin.id}`}
          ref={(el) => {
            coinRefs.current[i] = el;
          }}
          position={[coin.x, ROAD_TOP_Y + 0.52, coin.z]}
        >
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.11, 20]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#d97706"
              emissiveIntensity={0.45}
              metalness={0.7}
              roughness={0.22}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[0.38, 0.055, 8, 22]} />
            <meshStandardMaterial color="#fef08a" metalness={0.82} roughness={0.16} />
          </mesh>
        </group>
      ))}

      {/* Boulevard streetlamps */}
      {STREET_LAMPS.map((lamp, idx) => (
        <group key={`lamp-${idx}`} position={[lamp.x, ROAD_TOP_Y, lamp.z]} rotation={[0, lamp.rotY, 0]}>
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 3.6, 8]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh position={[0, 3.55, 0.42]}>
            <boxGeometry args={[0.12, 0.1, 0.9]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh position={[0, 3.45, 0.78]}>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}

      {/* Stylized outer skyline buildings framing the city block */}
      {OUTER_BUILDINGS.map((b, idx) => (
        <group key={`bg-b-${idx}`} position={[b.x, -0.295, b.z]}>
          <mesh position={[0, b.h * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial map={buildingTexMap[b.color]} roughness={0.72} metalness={0.08} />
          </mesh>
          <mesh position={[0, b.h + 0.25, 0]}>
            <boxGeometry args={[b.w + 0.4, 0.5, b.d + 0.4]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* Stylized low-poly trees around the outer park ring */}
      {OUTER_TREES.map(([tx, tz, s], idx) => (
        <group key={`bg-t-${idx}`} position={[tx, -0.295, tz]} scale={s}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.24, 1.8, 7]} />
            <meshStandardMaterial color="#7c4f2d" roughness={0.95} />
          </mesh>
          <mesh position={[0, 2.35, 0]} castShadow>
            <coneGeometry args={[1.05, 2.1, 7]} />
            <meshStandardMaterial color="#3c8a47" roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.35, 0]} castShadow>
            <coneGeometry args={[0.78, 1.55, 7]} />
            <meshStandardMaterial color="#4ca657" roughness={0.88} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
