import { useMemo, useEffect, forwardRef, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { ROAD_TOP_Y } from './track';

export const CAR_SCALE = 0.92;

export interface CarRigHandle {
  root: THREE.Group | null;
  chassis: THREE.Group | null;
  wheelPivots: Array<THREE.Group | null>; // FL, FR steering pivots
  wheelSpins: Array<THREE.Group | null>;  // FL, FR, BL, BR spin groups
  brakeMat: THREE.MeshBasicMaterial;
  flameLeft: THREE.Mesh | null;
  flameRight: THREE.Mesh | null;
}

interface WheelPart {
  key: string;
  geometry: THREE.BufferGeometry;
  materials: THREE.Material | THREE.Material[];
  center: THREE.Vector3;
  isFront: boolean;
}

export const PlayerCar = forwardRef<CarRigHandle, { gltf: THREE.Group }>(({ gltf }, ref) => {
  const rootRef = useRef<THREE.Group | null>(null);
  const chassisRef = useRef<THREE.Group | null>(null);
  const pivotFL = useRef<THREE.Group | null>(null);
  const pivotFR = useRef<THREE.Group | null>(null);
  const spinFL = useRef<THREE.Group | null>(null);
  const spinFR = useRef<THREE.Group | null>(null);
  const spinBL = useRef<THREE.Group | null>(null);
  const spinBR = useRef<THREE.Group | null>(null);
  const flameL = useRef<THREE.Mesh | null>(null);
  const flameR = useRef<THREE.Mesh | null>(null);

  const brakeMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#991b1b' }),
    [],
  );

  const contactShadowTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 96, 12, 64, 96, 62);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
    grad.addColorStop(0.6, 'rgba(2, 6, 23, 0.28)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 192);
    return new THREE.CanvasTexture(c);
  }, []);

  // Split Red Car GLB into body + 4 individually hub-centered wheels.
  const carParts = useMemo(() => {
    const bodyMeshes: Array<{ key: string; geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[] }> = [];
    const wheels: WheelPart[] = [];
    let minY = 0;

    gltf.updateMatrixWorld(true);
    gltf.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const geo = child.geometry.clone();
      geo.computeBoundingBox();
      const bb = geo.boundingBox!;
      if (bb.min.y < minY) minY = bb.min.y;

      const name = child.name || child.parent?.name || '';
      const lower = name.toLowerCase();
      if (lower.includes('wheel')) {
        const center = new THREE.Vector3();
        bb.getCenter(center);
        geo.translate(-center.x, -center.y, -center.z);
        wheels.push({
          key: lower,
          geometry: geo,
          materials: child.material,
          center,
          isFront: lower.includes('front'),
        });
      } else {
        bodyMeshes.push({
          key: name || 'body',
          geo,
          mat: child.material,
        });
      }
    });

    return { bodyMeshes, wheels, groundOffset: -minY * CAR_SCALE };
  }, [gltf]);

  useEffect(() => {
    return () => {
      carParts.bodyMeshes.forEach((b) => b.geo.dispose());
      carParts.wheels.forEach((w) => w.geometry.dispose());
      brakeMat.dispose();
      contactShadowTex.dispose();
    };
  }, [carParts, brakeMat, contactShadowTex]);

  useImperativeHandle(
    ref,
    () => ({
      get root() {
        return rootRef.current;
      },
      get chassis() {
        return chassisRef.current;
      },
      get wheelPivots() {
        return [pivotFL.current, pivotFR.current];
      },
      get wheelSpins() {
        return [spinFL.current, spinFR.current, spinBL.current, spinBR.current];
      },
      brakeMat,
      get flameLeft() {
        return flameL.current;
      },
      get flameRight() {
        return flameR.current;
      },
    }),
    [brakeMat],
  );

  const fl = carParts.wheels.find((w) => w.isFront && w.center.x < 0);
  const fr = carParts.wheels.find((w) => w.isFront && w.center.x >= 0);
  const bl = carParts.wheels.find((w) => !w.isFront && w.center.x < 0);
  const br = carParts.wheels.find((w) => !w.isFront && w.center.x >= 0);

  return (
    <group ref={rootRef} position={[0, ROAD_TOP_Y, 0]}>
      {/* Soft radial contact shadow underneath car */}
      <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[1.42, 2.25]} />
        <meshBasicMaterial map={contactShadowTex} transparent depthWrite={false} />
      </mesh>

      <group scale={CAR_SCALE} position={[0, carParts.groundOffset, 0]}>
        {/* Suspended body chassis (rolls/pitches smoothly on acceleration & turns) */}
        <group ref={chassisRef}>
          {carParts.bodyMeshes.map((b, i) => (
            <mesh
              key={`${b.key}-${i}`}
              geometry={b.geo}
              material={b.mat}
              castShadow
              receiveShadow
            />
          ))}

          {/* Rear tail / brake lights (glow brighter when braking or drifting) */}
          <mesh position={[-0.36, 0.03, 0.89]}>
            <boxGeometry args={[0.18, 0.09, 0.04]} />
            <primitive object={brakeMat} attach="material" />
          </mesh>
          <mesh position={[0.36, 0.03, 0.89]}>
            <boxGeometry args={[0.18, 0.09, 0.04]} />
            <primitive object={brakeMat} attach="material" />
          </mesh>

          {/* Front headlights */}
          <mesh position={[-0.35, 0.02, -0.99]}>
            <boxGeometry args={[0.18, 0.08, 0.04]} />
            <meshBasicMaterial color="#fef9c3" />
          </mesh>
          <mesh position={[0.35, 0.02, -0.99]}>
            <boxGeometry args={[0.18, 0.08, 0.04]} />
            <meshBasicMaterial color="#fef9c3" />
          </mesh>

          {/* Nitro exhaust flames (visible while boosting) */}
          <mesh
            ref={flameL}
            position={[-0.2, -0.09, 1.18]}
            rotation={[Math.PI / 2, 0, 0]}
            visible={false}
          >
            <coneGeometry args={[0.09, 0.56, 8]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
          </mesh>
          <mesh
            ref={flameR}
            position={[0.2, -0.09, 1.18]}
            rotation={[Math.PI / 2, 0, 0]}
            visible={false}
          >
            <coneGeometry args={[0.09, 0.56, 8]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
          </mesh>
        </group>

        {/* Front-left steering + spinning wheel */}
        {fl && (
          <group ref={pivotFL} position={fl.center}>
            <group ref={spinFL}>
              <mesh geometry={fl.geometry} material={fl.materials} castShadow />
            </group>
          </group>
        )}

        {/* Front-right steering + spinning wheel */}
        {fr && (
          <group ref={pivotFR} position={fr.center}>
            <group ref={spinFR}>
              <mesh geometry={fr.geometry} material={fr.materials} castShadow />
            </group>
          </group>
        )}

        {/* Back-left spinning wheel */}
        {bl && (
          <group position={bl.center}>
            <group ref={spinBL}>
              <mesh geometry={bl.geometry} material={bl.materials} castShadow />
            </group>
          </group>
        )}

        {/* Back-right spinning wheel */}
        {br && (
          <group position={br.center}>
            <group ref={spinBR}>
              <mesh geometry={br.geometry} material={br.materials} castShadow />
            </group>
          </group>
        )}
      </group>
    </group>
  );
});

PlayerCar.displayName = 'PlayerCar';
