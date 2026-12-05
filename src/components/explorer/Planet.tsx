import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { planetTexture, hex } from './planetTextures';
import { OrbitRing } from './OrbitRing';
import type { PlanetDatum } from '../../data/planets';

interface PlanetProps {
  datum: PlanetDatum;
  selected: boolean;
  onSelect: (id: string) => void;
  registerPosition: (id: string, pos: THREE.Vector3) => void;
  reduced: boolean;
}

function Moon({ reduced }: { reduced: boolean }) {
  const mesh = useRef<THREE.Mesh>(null!);
  const angle = useRef(0);
  const dist = 3.5;
  useFrame((state, delta) => {
    if (reduced) return;
    angle.current += 0.11 * delta;
    mesh.current!.position.set(Math.sin(angle.current) * dist, 0, Math.cos(angle.current) * dist);
    mesh.current!.rotation.y += 0.01 * delta;
  });
  const tex = planetTexture('mercury');
  return (
    <mesh ref={mesh} scale={0.6}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial map={tex} />
    </mesh>
  );
}

/* Canvas text texture for planet name labels. */
function nameTexture(name: string, color: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#020205';
  ctx.fillRect(0, 0, 512, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px Space Grotesk, Orbitron, sans-serif';
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 10;
  ctx.fillText(name, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function Planet({ datum, selected, onSelect, registerPosition, reduced }: PlanetProps) {
  const group = useRef<THREE.Group>(null!);
  const mesh = useRef<THREE.Mesh>(null!);
  const angle = useRef(Math.random() * Math.PI * 2);
  const spin = useRef(0);
  const worldPos = useRef(new THREE.Vector3());
  const tex = planetTexture(datum.id);
  const labelTex = nameTexture(datum.name, datum.color);

  useFrame((state, delta) => {
    if (!reduced) {
      angle.current += datum.speed * delta;
      spin.current += 0.006 * delta;
      group.current!.position.set(
        Math.sin(angle.current) * datum.dist,
        0,
        Math.cos(angle.current) * datum.dist
      );
      group.current!.rotation.y = spin.current;
      if (datum.tilt) group.current!.rotation.z = datum.tilt;
      mesh.current!.rotation.y += 0.004 * delta;
    }
    // Always register the (possibly static) world position so the camera can find it.
    group.current!.getWorldPosition(worldPos.current);
    registerPosition(datum.id, worldPos.current);
  });

  const ringMesh = datum.hasRings ? (
    <mesh
      rotation={[Math.PI / 2, 0, 0]}
      scale={[datum.size * 1.05, datum.size * 1.05, datum.size * 1.05]}
    >
      <ringGeometry args={[datum.size * 1.12, datum.size * 2.1, 64]} />
      <meshStandardMaterial color={0xc9a65c} transparent opacity={0.5} side={THREE.DoubleSide} />
    </mesh>
  ) : null;

  const scale = selected ? datum.size * 1.3 : datum.size;

  return (
    <group ref={group}>
      <OrbitRing radius={datum.dist} />
      {ringMesh}
      <mesh
        ref={mesh}
        position={[datum.dist, 0, 0]}
        scale={[scale, scale, scale]}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect(datum.id);
        }}
        onPointerOver={() => {
          mesh.current!.scale.setScalar(datum.size * 1.15);
        }}
        onPointerOut={() => {
          mesh.current!.scale.setScalar(datum.size);
        }}
      >
        <sphereGeometry args={[1, 40, 40]} />
        <meshStandardMaterial map={tex} color={hex(parseInt(datum.color.slice(1), 16))} />
      </mesh>
      {datum.hasMoon && <Moon reduced={reduced} />}
      {/* Name label floating above the planet, always facing camera */}
      <sprite
        position={[0, datum.size + 0.9, 0]}
        scale={[datum.size * 1.6, datum.size * 0.5, 1]}
        material={new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthWrite: false })}
      />
      <pointLight intensity={0.16} distance={datum.dist * 3} decay={2} />
    </group>
  );
}
