import * as THREE from 'three';

interface OrbitRingProps {
  radius: number;
  opacity?: number;
}

export function OrbitRing({ radius, opacity = 0.07 }: OrbitRingProps) {
  return (
    <mesh
      rotation={[Math.PI / 2, 0, 0]}
      scale={[radius, radius, radius]}
      renderOrder={0}
    >
      <ringGeometry args={[0.988, 1.012, 128]} />
      <meshBasicMaterial
        color={0x22d3ee}
        transparent
        opacity={opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}
