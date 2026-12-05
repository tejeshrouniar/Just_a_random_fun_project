import { useRef, useState, useCallback, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import { getPlanet, planetsOnly, type PlanetId } from '../../data/planets';
import { useReducedMotion } from '../../lib/useReducedMotion';

interface SolarSystemSceneProps {
  onSelect?: (id: string) => void;
  onOverview?: () => void;
  selectedId?: string | null;
  reduced: boolean;
  gltf: THREE.Group | null;
}

const ALL_IDS: PlanetId[] = ['sun', ...planetsOnly.map((p) => p.id)];

function matchPlanetId(materialName: string): string | null {
  const n = (materialName || '').toLowerCase();
  // Exact match first (e.g. "saturn" → saturn, not saturn_ring)
  for (const id of ALL_IDS) {
    if (n === id) return id;
  }
  // Prefix match for ring variants (e.g. "saturn_ring" → saturn)
  for (const id of ALL_IDS) {
    if (n.startsWith(id + '_')) return id;
  }
  return null;
}

/* Inner component rendered INSIDE <Canvas> — can use R3F hooks safely. */
function SceneContent({
  planetMeshes,
  positionsRef,
  groupScale,
  selectedId,
  isReduced,
  onSelect,
  onOverview,
  gltfProp,
}: {
  planetMeshes: Array<{
    id: string;
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
    worldPosition: THREE.Vector3;
    orbitRadius: number;
  }>;
  positionsRef: React.MutableRefObject<Record<string, THREE.Vector3>>;
  groupScale: number;
  selectedId: string | null;
  isReduced: boolean;
  onSelect: (id: string) => void;
  onOverview: () => void;
  gltfProp: THREE.Group | null;
}) {
  const { camera } = useThree();
  const [hoverId, setHoverId] = useState<string | null>(null);
  const planetRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const angleRefs = useRef<Record<string, number>>({});

  const onPointerDown = useCallback(
    (id: string) => {
      onSelect?.(id);
    },
    [onSelect]
  );

    // Animate planets: orbit around Sun + self-rotation (paused under reduced motion)
  useFrame((state, delta) => {
    const cam = state.camera;
    const damp = isReduced ? 1 : 1 - Math.exp(-0.15 * delta * 60);

    // Update OrbitControls target when following a selected planet
    if (selectedId) {
      const mesh = planetRefs.current[selectedId];
      if (mesh) {
        const scaled = mesh.position.clone().multiplyScalar(groupScale);
        const offset = 12 * groupScale; // closer so planet fills the view
        const target = new THREE.Vector3(
          scaled.x + offset * 0.6,
          scaled.y + offset * 0.9,
          scaled.z + offset * 0.6
        );
        cam.position.lerp(target, damp);
        cam.lookAt(scaled.x, scaled.y, scaled.z);
      }
    } else {
      const dist = 70 * groupScale;
      cam.position.lerp(new THREE.Vector3(0, dist * 0.33, dist), damp);
      cam.lookAt(0, 0, 0);
    }

    if (isReduced) return;

    // Animate each planet: orbit + spin
    planetMeshes.forEach(({ id, orbitRadius }) => {
      const mesh = planetRefs.current[id];
      if (!mesh) return;

      // Initialize angle
      if (angleRefs.current[id] === undefined) {
        angleRefs.current[id] = Math.random() * Math.PI * 2;
      }

      const datum = getPlanet(id as PlanetId);
      const speed = datum?.speed ?? 0.01;

      // Orbit around Sun (Y axis rotation of position)
      angleRefs.current[id] += speed * delta;
      const x = Math.sin(angleRefs.current[id]) * orbitRadius;
      const z = Math.cos(angleRefs.current[id]) * orbitRadius;
      mesh.position.set(x, 0, z);

      // Self-rotation
      mesh.rotation.y += 0.01 * delta;

      // Scale up selected planet so it's clearly visible
      const isSelected = selectedId === id || hoverId === id;
      const targetScale = isSelected ? 4 : 1;
      mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    });
  });

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight
        position={[0, 0, 0]}
        intensity={8}
        distance={800 * groupScale}
        decay={1}
        color={0xffd24a}
      />
      <pointLight
        position={[100 * groupScale, 100 * groupScale, 100 * groupScale]}
        intensity={2}
        distance={800 * groupScale}
        decay={1}
        color={0xffffff}
      />

      <Stars radius={250 * groupScale} depth={55} count={2000} factor={2} saturation={0} speed={0} />

      {/* OrbitControls — drag to rotate, scroll to zoom, right-click to pan */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        autoRotate={!isReduced}
        autoRotateSpeed={0.5}
        minDistance={15 * groupScale}
        maxDistance={600 * groupScale}
        dampingFactor={0.05}
        enableDamping={true}
      />

      {/* The Sun — procedural, at center (GLTF has no sun mesh). 
          Kept small so planets aren't swallowed by it. */}
      <mesh>
        <sphereGeometry args={[3 * groupScale, 40, 40]} />
        <meshStandardMaterial
          color={0xffd24a}
          emissive={0xffb62a}
          emissiveIntensity={3}
        />
      </mesh>

      {/* Each planet rendered individually so onPointerDown works */}
      <group scale={[groupScale, groupScale, groupScale]}>
        {planetMeshes.map(({ id, geometry, material, worldPosition, orbitRadius }, idx) => {
          const datum = getPlanet(id as PlanetId);
          const isSun = id === 'sun';
          const selected = selectedId === id || hoverId === id;

          // Scale up planet positions so they sit clearly outside the Sun.
          const SPREAD = 1.6;
          const initialX = worldPosition.x * SPREAD;
          const initialZ = worldPosition.z * SPREAD;

          return (
            <mesh
              ref={(ref) => {
                planetRefs.current[id] = ref;
              }}
              key={`${id}-${idx}`}
              position={[initialX, 0, initialZ]}
              geometry={geometry}
              material={
                selected
                  ? new THREE.MeshStandardMaterial({
                      map: (material as THREE.MeshStandardMaterial).map,
                      color: 0xffffff,
                    })
                  : material
              }
              onPointerDown={(e) => {
                e.stopPropagation();
                onPointerDown(id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoverId(id);
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                setHoverId(null);
              }}
            >
              {isSun && (
                <>
                  {/* Sun glow shell */}
                  <mesh scale={[2.5, 2.5, 2.5]}>
                    <sphereGeometry args={[3 * groupScale, 40, 40]} />
                    <meshStandardMaterial
                      color={0xffd24a}
                      emissive={0xffb62a}
                      emissiveIntensity={1.2}
                      transparent
                      opacity={0.16}
                      depthWrite={false}
                    />
                  </mesh>
                </>
              )}
            </mesh>
          );
        })}
      </group>

      {/* Click empty space to return to overview. */}
      <mesh
        onPointerDown={() => onOverview?.()}
        onPointerOver={() => setHoverId(null)}
      >
        <sphereGeometry args={[400, 32, 32]} />
        <meshBasicMaterial color={0x020205} side={THREE.BackSide} />
      </mesh>
    </>
  );
}

export function SolarSystemScene({
  onSelect = () => {},
  onOverview = () => {},
  selectedId = null,
  reduced,
  gltf: gltfProp,
}: SolarSystemSceneProps) {
  const { reduced: rm } = useReducedMotion();
  const isReduced = reduced || rm;
  const [ready, setReady] = useState(false);
  const [planetMeshes, setPlanetMeshes] = useState<
    Array<{
      id: string;
      geometry: THREE.BufferGeometry;
      material: THREE.Material;
      worldPosition: THREE.Vector3;
      orbitRadius: number;
    }>
  >([]);
  const positionsRef = useRef<Record<string, THREE.Vector3>>({});
  const [groupScale, setGroupScale] = useState(1);

  // Process the GLTF scene graph: match planet meshes by material name,
  // compute world positions, compute bounding box for adaptive scale.
  useEffect(() => {
    const gltf = gltfProp;
    if (!gltf) return;
    const found: Array<{
      id: string;
      geometry: THREE.BufferGeometry;
      material: THREE.Material;
      worldPosition: THREE.Vector3;
      orbitRadius: number;
    }> = [];
    const box = new THREE.Box3();

    gltf.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh) {
        const matName = child.material?.name || '';
        const id = matchPlanetId(matName);
        const datum = id ? getPlanet(id as PlanetId) : null;

        if (id) {
          // Skip duplicate planet ids (e.g. saturn_ring also maps to "saturn")
          if (found.some((f) => f.id === id)) return;

          // Compute world position by applying the object's world matrix
          const worldPos = new THREE.Vector3();
          child.getWorldPosition(worldPos);
          // Scale up by SPREAD so planets sit outside the Sun
          worldPos.multiplyScalar(1.6);
          positionsRef.current[id] = worldPos;

          box.expandByPoint(worldPos);

          found.push({
            id,
            geometry: child.geometry,
            material: child.material,
            worldPosition: worldPos,
            orbitRadius: worldPos.length() * 0.8, // worldPos already scaled by SPREAD
          });
        } else {
          // Still include non-planet meshes in bounding box
          const worldBox = new THREE.Box3().setFromObject(child);
          box.union(worldBox);
        }
      }
    });

    // Also check the root position
    const rootPos = new THREE.Vector3();
    gltf.getWorldPosition(rootPos);
    box.expandByPoint(rootPos);

    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const targetScale = maxDim > 0 ? 40 / maxDim : 1;
    setGroupScale(targetScale);
    setPlanetMeshes(found);
    setReady(true);

    console.log('[SolarSystemScene] GLTF processed:', {
      matchedCount: found.length,
      ids: found.map((m) => m.id),
      groupScale,
      boxMin: box.min.toArray(),
      boxMax: box.max.toArray(),
    });
  }, [gltfProp]);

  if (!ready) return null;

  return (
    <Canvas
      camera={{ position: [0, 20, 60], fov: 45 }}
      shadows
      dpr={Math.min(window.devicePixelRatio || 1, 2)}
    >
      <SceneContent
        planetMeshes={planetMeshes}
        positionsRef={positionsRef}
        groupScale={groupScale}
        selectedId={selectedId}
        isReduced={isReduced}
        onSelect={onSelect}
        onOverview={onOverview}
        gltfProp={gltfProp}
      />
    </Canvas>
  );
}

export function SolarSystemSceneFallback() {
  return null;
}
