import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { planetTexture } from './planetTextures';

/* The Sun — main light source, gentle pulse, no glare excess. */
interface SunProps {
  reduced: boolean;
}

export function Sun({ reduced }: SunProps) {
  const mesh = useRef<THREE.Mesh>(null!);
  const pulse = useRef(0);

  useFrame((state, delta) => {
    if (reduced) return;
    pulse.current += 0.008 * delta;
    mesh.current!.scale.setScalar(1 + Math.sin(pulse.current) * 0.018);
    mesh.current!.rotation.y += 0.004 * delta;
  });

  const tex = planetTexture('sun');

  return (
    <>
      <pointLight position={[0, 0, 0]} intensity={2.2} distance={220} decay={1.5} color={0xffd24a} />
      <ambientLight intensity={0.16} />
      <mesh ref={mesh}>
        <sphereGeometry args={[8, 40, 40]} />
        <meshStandardMaterial
          map={tex}
          emissive={0xffb62a}
          emissiveIntensity={2.6}
          color={0xfff0b6}
        />
      </mesh>
      {/* subtle glow shell */}
      <mesh scale={[2.3, 2.3, 2.3]}>
        <sphereGeometry args={[8, 40, 40]} />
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
  );
}
