import { useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { OBJLoader } from 'three-stdlib';
import { MTLLoader } from 'three-stdlib';
import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  Procedural planet textures (fallback)                             */
/* ------------------------------------------------------------------ */
const BASE: Record<string, string> = {
  mercury: '#a5a5a5', venus: '#e3bb76', earth: '#1e6f9e', mars: '#d15f41',
  jupiter: '#d4a373', saturn: '#c9a65c', uranus: '#bbe1e4', neptune: '#5b7dff',
};

function noiseBlob(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, seed: number) {
  ctx.beginPath();
  const count = 7 + (seed % 5);
  for (let i = 0; i <= count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const r = radius * (0.75 + 0.5 * Math.sin(seed * 7 + i * 2.3 + Math.sin(i)));
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function planetTexture(kind: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = BASE[kind] ?? '#666666';
  ctx.fillRect(0, 0, 512, 512);
  const cx = 256, cy = 256;
  if (kind === 'earth') {
    ctx.fillStyle = '#4c9a2a';
    for (let i = 0; i < 14; i++) {
      const nx = 80 + Math.random() * 352, ny = 80 + Math.random() * 352, r = 45 + Math.random() * 70;
      noiseBlob(ctx, nx, ny, r, i); ctx.fill();
    }
    ctx.fillStyle = '#e6f3ff';
    ctx.beginPath(); ctx.arc(cx, 34, 44, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, 512 - 34, 44, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'mars') {
    ctx.fillStyle = '#8b3a2a';
    for (let i = 0; i < 16; i++) {
      const nx = 60 + Math.random() * 392, ny = 60 + Math.random() * 392;
      noiseBlob(ctx, nx, ny, 40 + Math.random() * 60, i * 3 + 1); ctx.fill();
    }
    ctx.fillStyle = '#a64a2e';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.ellipse(120 + i * 60, 150 + i * 40, 50, 30, Math.random(), 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'jupiter') {
    for (let i = 0; i < 512; i += 26) {
      ctx.fillStyle = i % 52 < 26 ? '#c99a76' : '#e8c498';
      ctx.fillRect(0, i, 512, 20 + Math.random() * 8);
    }
    ctx.fillStyle = 'rgba(80, 50, 40, 0.35)';
    ctx.beginPath(); ctx.ellipse(340, 180, 60, 45, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'saturn') {
    ctx.fillStyle = '#d9c07e';
    for (let i = 0; i < 512; i += 22) {
      ctx.fillStyle = i % 44 < 22 ? '#e6d4a0' : '#b8934c';
      ctx.fillRect(0, i, 512, 14 + Math.random() * 6);
    }
  } else if (kind === 'uranus') {
    ctx.fillStyle = '#aee0e6';
    for (let i = 0; i < 512; i += 30) {
      ctx.fillStyle = i % 60 < 30 ? '#cbeef0' : '#99cfd6';
      ctx.fillRect(0, i, 512, 18);
    }
  } else if (kind === 'neptune') {
    ctx.fillStyle = '#4a6be8';
    for (let i = 0; i < 512; i += 24) {
      ctx.fillStyle = i % 48 < 24 ? '#6c8eff' : '#3a56c9';
      ctx.fillRect(0, i, 512, 16 + Math.random() * 6);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(360, 150, 38, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'venus') {
    ctx.fillStyle = '#f2c97e';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath(); ctx.arc(100 + Math.random() * 312, 100 + Math.random() * 312, 25 + Math.random() * 45, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#7a7a7a';
    for (let i = 0; i < 30; i++) {
      const nx = 40 + Math.random() * 432, ny = 40 + Math.random() * 432, r = 6 + Math.random() * 22;
      ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  return new THREE.CanvasTexture(c);
}

function hex(num: number) {
  return `#${num.toString(16).padStart(6, '0')}`;
}

/* ------------------------------------------------------------------ */
/*  Moon                                                              */
/* ------------------------------------------------------------------ */
function Moon() {
  const mesh = useRef<THREE.Mesh>(null!);
  const angle = useRef(0);
  const dist = 3;
  useFrame((state, delta) => {
    angle.current += 0.11 * delta;
    mesh.current!.position.set(Math.sin(angle.current) * dist, 0, Math.cos(angle.current) * dist);
    mesh.current!.rotation.y += 0.01 * delta;
  });
  return (
    <mesh ref={mesh} scale={0.5}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial map={planetTexture('mercury')} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/*  Orbit ring                                                        */
/* ------------------------------------------------------------------ */
function OrbitRing({ radius }: { radius: number }) {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]} scale={[radius, radius, radius]}>
      <ringGeometry args={[0.986, 1.014, 128]} />
      <meshBasicMaterial color={0x22d3ee} transparent opacity={0.16} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/*  Planet (procedural, orbiting)                                     */
/* ------------------------------------------------------------------ */
interface PlanetProps {
  name: string; kind: string; size: number; dist: number; speed: number;
  color: number; rings?: boolean; moon?: boolean; tilt?: number;
}

function Planet({ name, kind, size, dist, speed, color, rings, moon, tilt = 0 }: PlanetProps) {
  const group = useRef<THREE.Group>(null!);
  const mesh = useRef<THREE.Mesh>(null!);
  const orbitAngle = useRef(Math.random() * Math.PI * 2);
  const spin = useRef(0);
  const tex = planetTexture(kind);

  useFrame((state, delta) => {
    orbitAngle.current += speed * delta;
    spin.current += 0.015 * delta;
    group.current!.position.x = Math.sin(orbitAngle.current) * dist;
    group.current!.position.z = Math.cos(orbitAngle.current) * dist;
    group.current!.rotation.y = spin.current;
    mesh.current!.rotation.y += 0.006 * delta;
    if (tilt) group.current!.rotation.z = tilt;
  });

  const ringMesh = rings ? (
    <mesh rotation={[Math.PI / 2, 0, 0]} scale={[size * 1.05, size * 1.05, size * 1.05]}>
      <ringGeometry args={[size * 1.12, size * 2.1, 64]} />
      <meshStandardMaterial color={0xc9a65c} transparent opacity={0.55} side={THREE.DoubleSide} />
    </mesh>
  ) : null;

  return (
    <group ref={group}>
      <OrbitRing radius={dist} />
      {ringMesh}
      <mesh ref={mesh} position={[dist, 0, 0]} scale={[size, size, size]}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial map={tex} color={hex(color)} />
      </mesh>
      {moon && <Moon />}
      <pointLight intensity={0.3} distance={dist * 2.5} decay={2} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Rocket (procedural)                                               */
/* ------------------------------------------------------------------ */
function Rocket() {
  const ref = useRef<THREE.Group>(null!);
  const t = useRef(0);
  useFrame((state, delta) => {
    t.current += delta * 0.35;
    const cycle = t.current;
    ref.current!.position.set(Math.sin(cycle) * 14, Math.sin(cycle * 2) * 6 - 3, Math.cos(cycle) * 16);
    ref.current!.rotation.y = Math.sin(cycle * 0.5) * 0.4;
    ref.current!.rotation.x = Math.cos(cycle) * 0.15;
    ref.current!.rotation.z = Math.sin(cycle) * 0.3;
    const glow = ref.current!.children[3] as THREE.Mesh;
    if (glow) glow.scale.setScalar(0.7 + Math.random() * 0.5);
  });
  return (
    <group ref={ref} position={[0, 0, 0]}>
      <mesh position={[0, 0.9, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.45, 1.2, 12]} />
        <meshStandardMaterial color={0xe2e8f0} roughness={0.2} metalness={0.6} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.36, 0.36, 1.7, 12]} />
        <meshStandardMaterial color={0x1e293b} roughness={0.35} metalness={0.8} />
      </mesh>
      <mesh position={[0, -0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.06, 0.55, 0.65]} />
        <meshStandardMaterial color={0x22d3ee} />
      </mesh>
      <mesh position={[0, -0.3, 0]} rotation={[Math.PI / 2, Math.PI / 2, 0]}>
        <boxGeometry args={[0.06, 0.55, 0.65]} />
        <meshStandardMaterial color={0x22d3ee} />
      </mesh>
      <mesh position={[0, -1.0, 0]} rotation={[Math.PI, 0, 0]}>
        <icosahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color={0x22d3ee} emissive={0x22d3ee} emissiveIntensity={2.5} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Asteroid belt (lightweight)                                       */
/* ------------------------------------------------------------------ */
function AsteroidBelt() {
  const scene = useThree((state) => state.scene);
  const meshRef = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const count = 300;
    const inner = 20, outer = 27;
    const geo = new THREE.IcosahedronGeometry(0.35, 1);
    const mat = new THREE.MeshStandardMaterial({ color: 0x7a7a7a, roughness: 0.9, vertexColors: true });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const m = new THREE.Matrix4();
    const s = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const colors: number[] = [];
    const c1 = new THREE.Color(0x6e6e6e), c2 = new THREE.Color(0x9aa0a6);
    const dummyColor = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = inner + Math.random() * (outer - inner);
      p.set(Math.cos(angle) * r, (Math.random() - 0.5) * 2.2, Math.sin(angle) * r);
      q.setFromEuler(new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0));
      s.setScalar(0.7 + Math.random() * 1.6);
      m.compose(p, q, s);
      inst.setMatrixAt(i, m);
      dummyColor.copy(c1).lerp(c2, Math.random());
      dummyColor.toArray(colors, i * 3);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    inst.frustumCulled = false;
    scene.add(inst);
    meshRef.current = inst;
    return () => {
      scene.remove(inst);
      inst.geometry.dispose();
      mat.dispose();
    };
  }, [scene]);
  return null;
}

/* ------------------------------------------------------------------ */
/*  Solar system model loaded from OBJ                                */
/* ------------------------------------------------------------------ */
function SolarSystemModel() {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    let cancelled = false;
    const mtlLoader = new MTLLoader();
    const objLoader = new OBJLoader();
    mtlLoader.setPath('/models/solarsystem/');
    mtlLoader.load('materials.mtl', (mtl) => {
      if (cancelled) return;
      mtl.preload();
      objLoader.setMaterials(mtl);
      objLoader.setPath('/models/solarsystem/');
      objLoader.load('model.obj', (obj) => {
        if (cancelled) return;
        obj.scale.set(0.4, 0.4, 0.4);
        obj.position.set(0, -2, 0);
        obj.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        scene.add(obj);
      }, undefined, (err) => {
        console.warn('OBJ load failed', err);
      });
    }, undefined, (err) => {
      console.warn('MTL load failed', err);
    });
    return () => { cancelled = true; };
  }, [scene]);
  return null;
}

/* ------------------------------------------------------------------ */
/*  Scene content inside Canvas                                       */
/* ------------------------------------------------------------------ */
function SceneContent() {
  const { scene, camera } = useThree();
  const sun = useRef<THREE.Mesh>(null!);
  const glow = useRef<THREE.Mesh>(null!);
  const rot = useRef(0);

  const planets = useMemo(() => [
    { name: 'Mercury', kind: 'mercury', size: 0.7, dist: 8, speed: 0.055, color: 0xa5a5a5 },
    { name: 'Venus', kind: 'venus', size: 1.0, dist: 12, speed: 0.04, color: 0xe3bb76 },
    { name: 'Earth', kind: 'earth', size: 1.05, dist: 17, speed: 0.03, color: 0x22a6ff, moon: true },
    { name: 'Mars', kind: 'mars', size: 0.9, dist: 22, speed: 0.024, color: 0xe2674a },
    { name: 'Jupiter', kind: 'jupiter', size: 2.3, dist: 31, speed: 0.012, color: 0xd4a373 },
    { name: 'Saturn', kind: 'saturn', size: 2.0, dist: 41, speed: 0.009, color: 0xc9a65c, rings: true, tilt: 0.35 },
    { name: 'Uranus', kind: 'uranus', size: 1.5, dist: 50, speed: 0.0065, color: 0xbbe1e4 },
    { name: 'Neptune', kind: 'neptune', size: 1.5, dist: 58, speed: 0.005, color: 0x5b7dff },
  ], []);

  useEffect(() => {
    camera.position.set(0, 30, 95);
    camera.lookAt(0, 0, 0);
    scene.fog = new THREE.Fog('#020205', 60, 160);
    const grid = new THREE.GridHelper(200, 40, 0x22d3ee, 0x22d3ee);
    grid.material.transparent = true;
    (grid.material as THREE.Material).opacity = 0.05;
    scene.add(grid);
    return () => {
      scene.fog = null;
      scene.remove(grid);
    };
  }, [scene, camera]);

  useFrame((state, delta) => {
    rot.current += 0.008 * delta;
    sun.current!.rotation.y += 0.012 * delta;
    glow.current!.scale.setScalar(1 + Math.sin(rot.current * 3) * 0.06);
    state.camera.position.z = 95 + Math.sin(rot.current * 0.25) * 6;
  });

  return (
    <>
      <group position={[0, 0, 0]}>
        <mesh ref={sun}>
          <sphereGeometry args={[6, 40, 40]} />
          <meshStandardMaterial color={0xffd24a} emissive={0xffb62a} emissiveIntensity={3} />
        </mesh>
        <mesh ref={glow} scale={[3.2, 3.2, 3.2]}>
          <sphereGeometry args={[6, 40, 40]} />
          <meshStandardMaterial color={0xffd24a} emissive={0xffb62a} emissiveIntensity={1.8} transparent opacity={0.2} />
        </mesh>
      </group>
      {planets.map((p) => (
        <Planet key={p.name} {...p} />
      ))}
      <AsteroidBelt />
      <Rocket />
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Solar System entry — full screen canvas                      */
/* ------------------------------------------------------------------ */
export default function SolarSystem() {
  return (
    <Canvas
      className="hero-canvas"
      camera={{ position: [0, 30, 95], fov: 45 }}
      shadows
      dpr={Math.min(window.devicePixelRatio || 1, 2)}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 10, 0]} intensity={1.5} decay={1.5} distance={150} />
      <Stars radius={130} depth={45} count={3000} factor={3} saturation={0} speed={0} />

      <SolarSystemModel />
      <SceneContent />
    </Canvas>
  );
}
