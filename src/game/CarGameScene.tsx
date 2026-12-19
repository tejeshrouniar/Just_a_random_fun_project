import { useRef, useEffect, useCallback, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CityWorld } from './CityWorld';
import { PlayerCar, type CarRigHandle } from './PlayerCar';
import { GameAudio } from './audio';
import type {
  CameraMode,
  GameMode,
  GamePhase,
  HudTelemetry,
  InputState,
  ObstacleBox,
  RaceResult,
} from './types';
import {
  BOOST_PADS,
  CHECKPOINTS,
  CHECKPOINT_DIRS,
  COINS,
  ROAD_TOP_Y,
  START_POS,
  TOTAL_LAPS,
  findNearestRespawn,
} from './track';

interface CarGameSceneProps {
  carGltf: THREE.Group;
  cityGltf: THREE.Group;
  roadBitsGltf: THREE.Group;
  mode: GameMode;
  phase: GamePhase;
  cameraMode: CameraMode;
  inputRef: React.MutableRefObject<InputState>;
  resetSignal: number;
  runId: number;
  audio: GameAudio;
  bestRaceMs: number | null;
  onHudUpdate: (hud: HudTelemetry) => void;
  onCountdownDone: () => void;
  onFinish: (result: RaceResult) => void;
  onContextLost: () => void;
}

const MAX_SPEED = 17.8;
const BOOST_MAX_SPEED = 24.8;
const REVERSE_MAX_SPEED = 7.2;
const ACCEL = 15.8;
const BRAKE = 26.0;
const DRAG = 1.65;
const CAR_RADIUS = 0.56;
const WHEEL_RADIUS = 0.14;
const PARTICLE_COUNT = 26;

interface ParticleData {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
}

function resolveCircleAABB(
  cx: number,
  cz: number,
  radius: number,
  box: ObstacleBox,
): { hit: boolean; nx: number; nz: number; push: number } {
  const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  const d2 = dx * dx + dz * dz;

  if (d2 >= radius * radius) {
    return { hit: false, nx: 0, nz: 0, push: 0 };
  }

  if (d2 > 1e-6) {
    const dist = Math.sqrt(d2);
    return { hit: true, nx: dx / dist, nz: dz / dist, push: radius - dist };
  }

  // Center is inside the box — push out toward the nearest edge.
  const left = cx - box.minX;
  const right = box.maxX - cx;
  const top = cz - box.minZ;
  const bottom = box.maxZ - cz;
  const minEdge = Math.min(left, right, top, bottom);
  if (minEdge === left) return { hit: true, nx: -1, nz: 0, push: left + radius };
  if (minEdge === right) return { hit: true, nx: 1, nz: 0, push: right + radius };
  if (minEdge === top) return { hit: true, nx: 0, nz: -1, push: top + radius };
  return { hit: true, nx: 0, nz: 1, push: bottom + radius };
}

function InnerGame({
  carGltf,
  cityGltf,
  roadBitsGltf,
  mode,
  phase,
  cameraMode,
  inputRef,
  resetSignal,
  runId,
  audio,
  bestRaceMs,
  onHudUpdate,
  onCountdownDone,
  onFinish,
}: Omit<CarGameSceneProps, 'onContextLost'>) {
  const { camera } = useThree();
  const carRef = useRef<CarRigHandle | null>(null);
  const obstaclesRef = useRef<ObstacleBox[]>([]);
  const collectedCoinsRef = useRef<Set<number>>(new Set());
  const [activeCheckpoint, setActiveCheckpoint] = useState(1);

  const carStateRef = useRef({
    x: START_POS.x,
    z: START_POS.z,
    yaw: START_POS.yaw,
    vx: 0,
    vz: 0,
    steer: 0,
    wheelSpin: 0,
    bodyRoll: 0,
    bodyPitch: 0,
    boost: 100,
    padBoostTimer: 0,
    shake: 0,
    isDrifting: false,
    isBoosting: false,
  });

  const raceStateRef = useRef({
    lap: 1,
    nextCheckpoint: 1,
    lastCheckpoint: 0,
    elapsedMs: 0,
    lapStartMs: 0,
    lapTimesMs: [] as number[],
    bestLapMs: null as number | null,
    countdownTimer: 3.0,
    lastCountdownCeil: 4,
    wrongWay: false,
  });

  const lastHudEmitRef = useRef(0);
  const prevResetRef = useRef(resetSignal);
  const smokeMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const particlesRef = useRef<ParticleData[]>(
    Array.from({ length: PARTICLE_COUNT }, () => ({
      active: false,
      life: 0,
      maxLife: 0.45,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      scale: 0.1,
    })),
  );
  const particleCursorRef = useRef(0);

  const handleObstaclesReady = useCallback((boxes: ObstacleBox[]) => {
    obstaclesRef.current = boxes;
  }, []);

  const resetCarToStart = useCallback(() => {
    const s = carStateRef.current;
    s.x = START_POS.x;
    s.z = START_POS.z;
    s.yaw = START_POS.yaw;
    s.vx = 0;
    s.vz = 0;
    s.steer = 0;
    s.bodyRoll = 0;
    s.bodyPitch = 0;
    s.boost = 100;
    s.padBoostTimer = 0;
    s.shake = 0;
    s.isDrifting = false;
    s.isBoosting = false;

    const r = raceStateRef.current;
    r.lap = 1;
    r.nextCheckpoint = 1;
    r.lastCheckpoint = 0;
    r.elapsedMs = 0;
    r.lapStartMs = 0;
    r.lapTimesMs = [];
    r.bestLapMs = null;
    r.countdownTimer = 3.0;
    r.lastCountdownCeil = 4;
    r.wrongWay = false;

    collectedCoinsRef.current.clear();
    setActiveCheckpoint(1);

    particlesRef.current.forEach((p) => {
      p.active = false;
      p.y = -10;
    });
  }, []);

  // Reset cleanly whenever a new run starts or mode switches to title.
  useEffect(() => {
    resetCarToStart();
  }, [runId, mode, resetCarToStart]);

  // Press R to respawn neatly on the nearest straightaway without losing race progress.
  useEffect(() => {
    if (resetSignal === prevResetRef.current) return;
    prevResetRef.current = resetSignal;
    if (phase !== 'playing') return;
    const s = carStateRef.current;
    const spot = findNearestRespawn(s.x, s.z);
    s.x = spot.x;
    s.z = spot.z;
    s.yaw = spot.yaw;
    s.vx = 0;
    s.vz = 0;
    s.bodyRoll = 0;
    s.bodyPitch = 0;
    s.padBoostTimer = 0;
  }, [resetSignal, phase]);

  const spawnParticle = useCallback((x: number, y: number, z: number, colorScale = 1) => {
    const idx = particleCursorRef.current;
    particleCursorRef.current = (idx + 1) % PARTICLE_COUNT;
    const p = particlesRef.current[idx];
    p.active = true;
    p.life = 0;
    p.maxLife = 0.35 + Math.random() * 0.2;
    p.x = x + (Math.random() - 0.5) * 0.14;
    p.y = y;
    p.z = z + (Math.random() - 0.5) * 0.14;
    p.vx = (Math.random() - 0.5) * 0.8;
    p.vy = 0.7 + Math.random() * 0.7;
    p.vz = (Math.random() - 0.5) * 0.8;
    p.scale = (0.14 + Math.random() * 0.1) * colorScale;
  }, []);

  // Reusable vectors
  const tmpCamGoal = useRef(new THREE.Vector3());
  const tmpLookGoal = useRef(new THREE.Vector3());
  const tmpLookCurr = useRef(new THREE.Vector3(START_POS.x, 0.5, START_POS.z));

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = carStateRef.current;
    const r = raceStateRef.current;
    const inp = inputRef.current;
    const rig = carRef.current;

    // 1. Countdown tick before race begins
    if (phase === 'countdown') {
      r.countdownTimer -= dt;
      const ceil = Math.ceil(r.countdownTimer);
      if (ceil < r.lastCountdownCeil && ceil >= 1 && ceil <= 3) {
        r.lastCountdownCeil = ceil;
        audio.playCountdown(false);
      }
      if (r.countdownTimer <= 0) {
        audio.playCountdown(true);
        onCountdownDone();
      }
    }

    // 2. Active arcade car physics
    const driving = phase === 'playing';
    const fwdX = -Math.sin(s.yaw);
    const fwdZ = -Math.cos(s.yaw);
    const rightX = Math.cos(s.yaw);
    const rightZ = -Math.sin(s.yaw);

    let forwardSpeed = s.vx * fwdX + s.vz * fwdZ;
    let lateralSpeed = s.vx * rightX + s.vz * rightZ;

    if (driving) {
      const steerInput = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
      const targetSteer = steerInput * 0.52;
      s.steer += (targetSteer - s.steer) * Math.min(1, dt * 11);

      const wantsBoost = (inp.boost && s.boost > 2 && inp.forward) || s.padBoostTimer > 0;
      s.isBoosting = wantsBoost;
      if (s.padBoostTimer > 0) s.padBoostTimer = Math.max(0, s.padBoostTimer - dt);

      if (wantsBoost && s.padBoostTimer <= 0) {
        s.boost = Math.max(0, s.boost - dt * 32);
      } else if (!wantsBoost) {
        s.boost = Math.min(100, s.boost + dt * 7);
      }

      const maxForward = wantsBoost ? BOOST_MAX_SPEED : MAX_SPEED;
      const accelForce = wantsBoost ? ACCEL * 1.55 : ACCEL;

      if (inp.forward) {
        forwardSpeed += accelForce * dt;
      } else if (inp.backward) {
        if (forwardSpeed > 0.6) {
          forwardSpeed -= BRAKE * dt;
        } else {
          forwardSpeed -= ACCEL * 0.72 * dt;
        }
      } else {
        // Gentle coasting drag
        forwardSpeed *= Math.max(0, 1 - DRAG * dt);
        if (Math.abs(forwardSpeed) < 0.08) forwardSpeed = 0;
      }

      // Clamp speed
      forwardSpeed = Math.max(-REVERSE_MAX_SPEED, Math.min(maxForward, forwardSpeed));

      // Drifting drops lateral grip and slightly boosts yaw responsiveness.
      const driftingNow = inp.drift && Math.abs(forwardSpeed) > 5.0 && Math.abs(steerInput) > 0.01;
      s.isDrifting = driftingNow;
      if (driftingNow) {
        s.boost = Math.min(100, s.boost + dt * 16);
      }

      const speedFactor = Math.min(Math.abs(forwardSpeed) / 7.5, 1);
      const steerDir = forwardSpeed >= -0.1 ? 1 : -1;
      const turnRate = driftingNow ? 2.65 : 2.18;
      s.yaw += steerInput * turnRate * speedFactor * steerDir * dt;

      const lateralGrip = driftingNow ? 2.3 : 9.4;
      lateralSpeed *= Math.max(0, 1 - lateralGrip * dt);

      // Recompute velocity in world coordinates using updated heading
      const nfX = -Math.sin(s.yaw);
      const nfZ = -Math.cos(s.yaw);
      const nrX = Math.cos(s.yaw);
      const nrZ = -Math.sin(s.yaw);

      s.vx = nfX * forwardSpeed + nrX * lateralSpeed;
      s.vz = nfZ * forwardSpeed + nrZ * lateralSpeed;

      s.x += s.vx * dt;
      s.z += s.vz * dt;

      // Resolve collisions against City Scene AABBs + outer boulevard walls
      let bumped = false;
      let maxBump = 0;
      for (let i = 0; i < obstaclesRef.current.length; i++) {
        const res = resolveCircleAABB(s.x, s.z, CAR_RADIUS, obstaclesRef.current[i]);
        if (!res.hit) continue;
        s.x += res.nx * res.push;
        s.z += res.nz * res.push;

        const vn = s.vx * res.nx + s.vz * res.nz;
        if (vn < 0) {
          const strength = Math.abs(vn);
          if (strength > 2.2) {
            bumped = true;
            maxBump = Math.max(maxBump, strength / 12);
          }
          // Slide smoothly along walls with mild bounce
          const bounce = 0.32;
          s.vx -= (1 + bounce) * vn * res.nx;
          s.vz -= (1 + bounce) * vn * res.nz;
          s.vx *= 0.88;
          s.vz *= 0.88;
        }
      }
      if (bumped) {
        s.shake = Math.min(0.45, s.shake + 0.14 + maxBump * 0.22);
        audio.playBump(maxBump);
      }

      // Spin wheels proportional to forward speed
      s.wheelSpin -= (forwardSpeed / WHEEL_RADIUS) * dt * 0.48;

      // Body pitch (nose lifts on accel/boost, dips on brake) & corner roll
      const targetPitch =
        inp.backward && forwardSpeed > 1
          ? 0.055
          : wantsBoost
            ? -0.05
            : inp.forward
              ? -0.025
              : 0;
      const targetRoll = -steerInput * speedFactor * (driftingNow ? 0.09 : 0.055);
      s.bodyPitch += (targetPitch - s.bodyPitch) * Math.min(1, dt * 8);
      s.bodyRoll += (targetRoll - s.bodyRoll) * Math.min(1, dt * 8);

      // Drift smoke puffs & nitro exhaust trail
      if ((driftingNow || wantsBoost) && Math.random() < 0.72) {
        const rearX = s.x - nfX * 0.78;
        const rearZ = s.z - nfZ * 0.78;
        spawnParticle(rearX + nrX * 0.34, ROAD_TOP_Y + 0.12, rearZ + nrZ * 0.34, wantsBoost ? 0.85 : 1.15);
        spawnParticle(rearX - nrX * 0.34, ROAD_TOP_Y + 0.12, rearZ - nrZ * 0.34, wantsBoost ? 0.85 : 1.15);
      }

      // Check coin pickups
      for (let i = 0; i < COINS.length; i++) {
        const c = COINS[i];
        if (collectedCoinsRef.current.has(c.id)) continue;
        const dx = s.x - c.x;
        const dz = s.z - c.z;
        if (dx * dx + dz * dz < 1.38 * 1.38) {
          collectedCoinsRef.current.add(c.id);
          s.boost = Math.min(100, s.boost + 14);
          audio.playCoin();
        }
      }

      // Check boost pads
      for (let i = 0; i < BOOST_PADS.length; i++) {
        const pad = BOOST_PADS[i];
        const dx = s.x - pad.x;
        const dz = s.z - pad.z;
        if (dx * dx + dz * dz < 1.75 * 1.75) {
          if (s.padBoostTimer < 0.45) {
            audio.playBoost();
            s.boost = Math.min(100, s.boost + 22);
          }
          s.padBoostTimer = 0.75;
        }
      }

      // Race timers, checkpoints, lap completion & wrong-way indicator
      if (mode === 'race') {
        r.elapsedMs += dt * 1000;
        const target = CHECKPOINTS[r.nextCheckpoint];
        const dx = s.x - target.x;
        const dz = s.z - target.z;
        if (dx * dx + dz * dz < 3.45 * 3.45) {
          r.lastCheckpoint = r.nextCheckpoint;
          if (r.nextCheckpoint === 0) {
            // Finished a full lap!
            const lapTime = r.elapsedMs - r.lapStartMs;
            r.lapTimesMs.push(lapTime);
            r.lapStartMs = r.elapsedMs;
            if (r.bestLapMs === null || lapTime < r.bestLapMs) {
              r.bestLapMs = lapTime;
            }
            if (r.lap >= TOTAL_LAPS) {
              const totalMs = r.elapsedMs;
              const medal: RaceResult['medal'] =
                totalMs <= 34000 ? 'Gold' : totalMs <= 46000 ? 'Silver' : 'Bronze';
              const isNewRecord = bestRaceMs === null || totalMs < bestRaceMs;
              audio.playFinish();
              onFinish({
                totalMs,
                bestLapMs: r.bestLapMs ?? totalMs,
                lapTimesMs: [...r.lapTimesMs],
                coins: collectedCoinsRef.current.size,
                totalCoins: COINS.length,
                isNewRecord,
                medal,
              });
            } else {
              r.lap += 1;
              r.nextCheckpoint = 1;
              setActiveCheckpoint(1);
              audio.playLap();
            }
          } else {
            r.nextCheckpoint = (r.nextCheckpoint + 1) % CHECKPOINTS.length;
            setActiveCheckpoint(r.nextCheckpoint);
            audio.playCheckpoint();
          }
        }

        const [ex, ez] = CHECKPOINT_DIRS[r.lastCheckpoint];
        r.wrongWay = forwardSpeed > 3.5 && nfX * ex + nfZ * ez < -0.55;
      } else {
        r.wrongWay = false;
      }

      // Procedural engine + screech sound
      audio.updateEngine(Math.abs(forwardSpeed) / MAX_SPEED, driftingNow, wantsBoost, true);
    } else {
      s.isDrifting = false;
      s.isBoosting = false;
      audio.updateEngine(0, false, false, false);
    }

    // 3. Apply transforms directly to Red Car rig (zero React re-renders!)
    if (rig?.root) {
      rig.root.position.set(s.x, ROAD_TOP_Y, s.z);
      rig.root.rotation.set(0, s.yaw, 0);
    }
    if (rig?.chassis) {
      rig.chassis.rotation.x = s.bodyPitch;
      rig.chassis.rotation.z = s.bodyRoll;
    }
    if (rig) {
      rig.wheelPivots.forEach((p) => {
        if (p) p.rotation.y = s.steer;
      });
      rig.wheelSpins.forEach((sp) => {
        if (sp) sp.rotation.x = s.wheelSpin;
      });
      const braking = driving && (inp.backward || s.isDrifting);
      rig.brakeMat.color.set(braking ? '#ff3b3b' : '#7f1d1d');
      const showFlame = driving && s.isBoosting;
      if (rig.flameLeft) {
        rig.flameLeft.visible = showFlame;
        if (showFlame) rig.flameLeft.scale.set(1, 0.8 + Math.random() * 0.6, 1);
      }
      if (rig.flameRight) {
        rig.flameRight.visible = showFlame;
        if (showFlame) rig.flameRight.scale.set(1, 0.8 + Math.random() * 0.6, 1);
      }
    }

    // 4. Update drift/boost smoke puffs
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particlesRef.current[i];
      const mesh = smokeMeshRefs.current[i];
      if (!mesh) continue;
      if (!p.active) {
        mesh.visible = false;
        continue;
      }
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        mesh.visible = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const frac = 1 - p.life / p.maxLife;
      mesh.visible = true;
      mesh.position.set(p.x, p.y, p.z);
      mesh.scale.setScalar(p.scale * (1 + (1 - frac) * 2.2));
      (mesh.material as THREE.MeshBasicMaterial).opacity = frac * 0.55;
    }

    // 5. Camera controller (Title orbit / Chase / Hood / Top-down)
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 1.4);
    const sx = (Math.random() - 0.5) * s.shake * 0.25;
    const sy = (Math.random() - 0.5) * s.shake * 0.18;

    const cfX = -Math.sin(s.yaw);
    const cfZ = -Math.cos(s.yaw);

    if (phase === 'title') {
      // Hero framing: keep the gleaming Red Car clearly visible in the upper-middle above the title panel.
      const angle = state.clock.elapsedTime * 0.24 + 0.55;
      tmpCamGoal.current.set(
        s.x - 5.2 + Math.cos(angle) * 2.2,
        2.55 + Math.sin(angle * 0.8) * 0.25,
        s.z + 4.8 + Math.sin(angle) * 1.4,
      );
      tmpLookGoal.current.set(s.x + 1.2, -0.55, s.z - 0.8);
      camera.position.lerp(tmpCamGoal.current, Math.min(1, dt * 4));
      tmpLookCurr.current.lerp(tmpLookGoal.current, Math.min(1, dt * 4));
      camera.lookAt(tmpLookCurr.current);
    } else if (cameraMode === 'chase') {
      const dist = s.isBoosting ? 6.4 : 5.7;
      tmpCamGoal.current.set(s.x - cfX * dist + sx, 3.05 + sy, s.z - cfZ * dist);
      tmpLookGoal.current.set(s.x + cfX * 3.0, 0.65, s.z + cfZ * 3.0);
      camera.position.lerp(tmpCamGoal.current, Math.min(1, dt * 8.2));
      tmpLookCurr.current.lerp(tmpLookGoal.current, Math.min(1, dt * 11));
      camera.lookAt(tmpLookCurr.current);
    } else if (cameraMode === 'hood') {
      tmpCamGoal.current.set(s.x + cfX * 0.35 + sx * 0.4, 0.98 + sy * 0.3, s.z + cfZ * 0.35);
      tmpLookGoal.current.set(s.x + cfX * 14, 0.62, s.z + cfZ * 14);
      camera.position.copy(tmpCamGoal.current);
      camera.lookAt(tmpLookGoal.current);
    } else {
      tmpCamGoal.current.set(s.x + sx, 24 + sy, s.z + 9.5);
      tmpLookGoal.current.set(s.x, 0, s.z);
      camera.position.lerp(tmpCamGoal.current, Math.min(1, dt * 7));
      tmpLookCurr.current.lerp(tmpLookGoal.current, Math.min(1, dt * 10));
      camera.lookAt(tmpLookCurr.current);
    }

    // Dynamic FOV punch during Nitro Boost
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = phase === 'title' ? 46 : cameraMode === 'hood' ? 68 : s.isBoosting ? 64 : 54;
      if (Math.abs(targetFov - camera.fov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
        camera.updateProjectionMatrix();
      }
    }

    // 6. Emit throttled telemetry snapshot (~20 Hz) for crisp React HUD
    const now = state.clock.elapsedTime;
    if (now - lastHudEmitRef.current > 0.05) {
      lastHudEmitRef.current = now;
      const absSpeed = Math.abs(forwardSpeed);
      const speedKmh = Math.round(absSpeed * 8.2);
      const gear =
        forwardSpeed < -0.5
          ? 'R'
          : absSpeed < 0.6
            ? 'N'
            : String(Math.min(5, 1 + Math.floor(speedKmh / 36)));

      onHudUpdate({
        speedKmh,
        gear,
        boost: Math.round(s.boost),
        isDrifting: s.isDrifting,
        isBoosting: s.isBoosting,
        lap: r.lap,
        totalLaps: TOTAL_LAPS,
        checkpoint: r.nextCheckpoint === 0 ? CHECKPOINTS.length : r.nextCheckpoint,
        totalCheckpoints: CHECKPOINTS.length,
        elapsedMs: r.elapsedMs,
        currentLapMs: r.elapsedMs - r.lapStartMs,
        bestLapMs: r.bestLapMs,
        bestRaceMs,
        coins: collectedCoinsRef.current.size,
        totalCoins: COINS.length,
        carX: s.x,
        carZ: s.z,
        carYaw: s.yaw,
        wrongWay: r.wrongWay,
        countdownValue: Math.max(0, Math.ceil(r.countdownTimer)),
        collectedCoinIds: Array.from(collectedCoinsRef.current),
      });
    }
  });

  return (
    <>
      <color attach="background" args={['#6fb6f5']} />
      <fog attach="fog" args={['#dceeff', 46, 130]} />

      {/* Warm golden-hour daylight lighting */}
      <hemisphereLight args={['#cbe5ff', '#657a55', 0.92]} />
      <directionalLight
        position={[32, 46, 26]}
        intensity={2.05}
        color="#fff6e0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-near={10}
        shadow-camera-far={120}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-24, 18, -28]} intensity={0.48} color="#9bc9ff" />

      <CityWorld
        cityGltf={cityGltf}
        roadBitsGltf={roadBitsGltf}
        onObstaclesReady={handleObstaclesReady}
        activeCheckpoint={activeCheckpoint}
        showRaceGates={mode === 'race' && (phase === 'playing' || phase === 'countdown')}
        collectedCoinsRef={collectedCoinsRef}
      />

      <PlayerCar ref={carRef} gltf={carGltf} />

      {/* Drift smoke / nitro trail particle pool */}
      <group>
        {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
          <mesh
            key={`smoke-${i}`}
            ref={(el) => {
              smokeMeshRefs.current[i] = el;
            }}
            visible={false}
          >
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial color="#f1f5f9" transparent opacity={0.45} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </>
  );
}

export function CarGameScene({ onContextLost, ...props }: CarGameSceneProps) {
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  return (
    <Canvas
      shadows
      camera={{ position: [START_POS.x + 8, 6, START_POS.z + 8], fov: 50, near: 0.15, far: 300 }}
      dpr={Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-label="City Drift 3D car game canvas"
      onCreated={({ gl }) => {
        const el = gl.domElement;
        const onLost = (e: Event) => {
          e.preventDefault();
          onContextLost();
        };
        el.addEventListener('webglcontextlost', onLost);
        cleanupRef.current = () => el.removeEventListener('webglcontextlost', onLost);
      }}
    >
      <InnerGame {...props} />
    </Canvas>
  );
}
