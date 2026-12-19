import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import { Play, RotateCcw, Home, Trophy, Compass, Flag } from 'lucide-react';
import { CarGameScene } from './game/CarGameScene';
import { GameHUD } from './game/GameHUD';
import { TitleOverlay } from './game/TitleOverlay';
import { TouchControls } from './game/TouchControls';
import { GameErrorBoundary } from './game/ErrorBoundary';
import { GameAudio } from './game/audio';
import { CHECKPOINTS, COINS, START_POS, TOTAL_LAPS, formatTime } from './game/track';
import type {
  CameraMode,
  GameMode,
  GamePhase,
  HudTelemetry,
  InputState,
  RaceResult,
} from './game/types';

const BEST_RECORD_KEY = 'city-drift:best-race-ms';

function readBestRace(): number | null {
  try {
    const raw = window.localStorage.getItem(BEST_RECORD_KEY);
    if (!raw) return null;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
}

function saveBestRace(ms: number) {
  try {
    window.localStorage.setItem(BEST_RECORD_KEY, String(Math.round(ms)));
  } catch {
    // ignore
  }
}

function disposeGltfTree(root: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.geometry) geos.add(obj.geometry);
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    list.forEach((m) => {
      if (!m) return;
      mats.add(m);
      Object.values(m).forEach((v) => {
        if (v instanceof THREE.Texture) texs.add(v);
      });
    });
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  texs.forEach((t) => t.dispose());
}

const INITIAL_HUD: HudTelemetry = {
  speedKmh: 0,
  gear: 'N',
  boost: 100,
  isDrifting: false,
  isBoosting: false,
  lap: 1,
  totalLaps: TOTAL_LAPS,
  checkpoint: 1,
  totalCheckpoints: CHECKPOINTS.length,
  elapsedMs: 0,
  currentLapMs: 0,
  bestLapMs: null,
  bestRaceMs: null,
  coins: 0,
  totalCoins: COINS.length,
  carX: START_POS.x,
  carZ: START_POS.z,
  carYaw: START_POS.yaw,
  wrongWay: false,
  countdownValue: 3,
  collectedCoinIds: [],
};

const CAMERA_ORDER: CameraMode[] = ['chase', 'hood', 'top'];

export default function App() {
  const [assets, setAssets] = useState<{
    car: THREE.Group;
    city: THREE.Group;
    roads: THREE.Group;
  } | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const [mode, setMode] = useState<GameMode>('race');
  const [phase, setPhase] = useState<GamePhase>('title');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudTelemetry>(() => ({
    ...INITIAL_HUD,
    bestRaceMs: readBestRace(),
  }));
  const [bestRaceMs, setBestRaceMs] = useState<number | null>(() => readBestRace());
  const [result, setResult] = useState<RaceResult | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [runId, setRunId] = useState(0);

  const audioRef = useRef<GameAudio | null>(null);
  if (!audioRef.current) {
    audioRef.current = new GameAudio();
  }

  const inputRef = useRef<InputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    drift: false,
    boost: false,
  });

  const clearInputs = useCallback(() => {
    const i = inputRef.current;
    i.forward = false;
    i.backward = false;
    i.left = false;
    i.right = false;
    i.drift = false;
    i.boost = false;
  }, []);

  // Load the 3 GLB models from public/models/ using BASE_URL.
  useEffect(() => {
    let cancelled = false;
    const loaded: THREE.Group[] = [];
    setLoadError(null);
    setLoadProgress(0);

    const loader = new GLTFLoader();
    const base = `${import.meta.env.BASE_URL}models/`;
    const progress = [0, 0, 0];
    const updatePct = (idx: number, evt: ProgressEvent) => {
      if (cancelled) return;
      progress[idx] = evt.total ? evt.loaded / evt.total : 0.5;
      setLoadProgress(Math.round(((progress[0] + progress[1] + progress[2]) / 3) * 100));
    };

    const loadOne = (file: string, idx: number) =>
      new Promise<THREE.Group>((resolve, reject) => {
        loader.load(
          `${base}${file}`,
          (gltf) => {
            if (cancelled) {
              disposeGltfTree(gltf.scene);
              reject(new Error('cancelled'));
              return;
            }
            progress[idx] = 1;
            setLoadProgress(Math.round(((progress[0] + progress[1] + progress[2]) / 3) * 100));
            loaded.push(gltf.scene);
            resolve(gltf.scene);
          },
          (evt) => updatePct(idx, evt),
          (err) => reject(err),
        );
      });

    Promise.all([
      loadOne('red_car.glb', 0),
      loadOne('city_scene.glb', 1),
      loadOne('road_bits.glb', 2),
    ])
      .then(([car, city, roads]) => {
        if (cancelled) return;
        setAssets({ car, city, roads });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load GLB assets:', err);
        setLoadError('Could not load the 3D city or car models.');
      });

    return () => {
      cancelled = true;
      loaded.forEach(disposeGltfTree);
      setAssets(null);
    };
  }, [retryCount]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.dispose();
    };
  }, []);

  const unlockAudio = useCallback(() => {
    audioRef.current?.unlock();
  }, []);

  const startGame = useCallback(
    (nextMode: GameMode) => {
      unlockAudio();
      clearInputs();
      setResult(null);
      setMode(nextMode);
      setRunId((n) => n + 1);
      setHud((prev) => ({
        ...INITIAL_HUD,
        bestRaceMs: prev.bestRaceMs,
      }));
      setPhase(nextMode === 'race' ? 'countdown' : 'playing');
    },
    [unlockAudio, clearInputs],
  );

  const cycleCamera = useCallback(() => {
    setCameraMode((prev) => CAMERA_ORDER[(CAMERA_ORDER.indexOf(prev) + 1) % CAMERA_ORDER.length]);
  }, []);

  const toggleMute = useCallback(() => {
    unlockAudio();
    setMuted((prev) => {
      const next = !prev;
      audioRef.current?.setMuted(next);
      return next;
    });
  }, [unlockAudio]);

  const togglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'playing') {
        clearInputs();
        return 'paused';
      }
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, [clearInputs]);

  const returnToTitle = useCallback(() => {
    clearInputs();
    setResult(null);
    setPhase('title');
    setRunId((n) => n + 1);
  }, [clearInputs]);

  const handleFinish = useCallback((raceResult: RaceResult) => {
    clearInputs();
    setResult(raceResult);
    setPhase('finished');
    if (raceResult.isNewRecord) {
      setBestRaceMs(raceResult.totalMs);
      saveBestRace(raceResult.totalMs);
    }
  }, [clearInputs]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      unlockAudio();

      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.forward = true;
      if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.backward = true;
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = true;
      if (code === 'Space') inputRef.current.drift = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inputRef.current.boost = true;

      if (!e.repeat) {
        if (code === 'KeyC' && (phase === 'playing' || phase === 'countdown')) cycleCamera();
        if (code === 'KeyR' && phase === 'playing') setResetSignal((n) => n + 1);
        if (code === 'KeyM') toggleMute();
        if ((code === 'KeyP' || code === 'Escape') && (phase === 'playing' || phase === 'paused')) {
          togglePause();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.forward = false;
      if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.backward = false;
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = false;
      if (code === 'Space') inputRef.current.drift = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inputRef.current.boost = false;
    };

    const onBlur = () => clearInputs();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [phase, cycleCamera, toggleMute, togglePause, unlockAudio, clearInputs]);

  if (contextLost) {
    return (
      <div className="fullscreen-state" role="alert">
        <div className="state-card">
          <h2>Graphics context lost</h2>
          <p>The browser reset the 3D WebGL context. Reload to jump back into City Drift.</p>
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Reload game
          </button>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="fullscreen-state" role="alert">
        <div className="state-card">
          <h2>Failed to load assets</h2>
          <p>{loadError}</p>
          <button type="button" className="btn-primary" onClick={() => setRetryCount((n) => n + 1)}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!assets) {
    return (
      <div className="fullscreen-state" role="status" aria-live="polite">
        <div className="loader-box">
          <div className="loader-wheel" aria-hidden="true" />
          <div className="loader-title">CITY DRIFT</div>
          <div className="loader-bar">
            <div className="loader-fill" style={{ width: `${Math.max(8, loadProgress)}%` }} />
          </div>
          <p className="loader-sub">Loading city &amp; car models… {loadProgress}%</p>
        </div>
      </div>
    );
  }

  return (
    <main className="game-root">
      <div className="canvas-layer">
        <GameErrorBoundary>
          <CarGameScene
            carGltf={assets.car}
            cityGltf={assets.city}
            roadBitsGltf={assets.roads}
            mode={mode}
            phase={phase}
            cameraMode={cameraMode}
            inputRef={inputRef}
            resetSignal={resetSignal}
            runId={runId}
            audio={audioRef.current!}
            bestRaceMs={bestRaceMs}
            onHudUpdate={setHud}
            onCountdownDone={() => setPhase('playing')}
            onFinish={handleFinish}
            onContextLost={() => setContextLost(true)}
          />
        </GameErrorBoundary>
      </div>

      {phase === 'title' && <TitleOverlay bestRaceMs={bestRaceMs} onStart={startGame} />}

      {(phase === 'playing' || phase === 'countdown') && (
        <>
          <GameHUD
            hud={hud}
            mode={mode}
            phase={phase}
            cameraMode={cameraMode}
            muted={muted}
            onCycleCamera={cycleCamera}
            onToggleMute={toggleMute}
            onResetCar={() => setResetSignal((n) => n + 1)}
            onPause={togglePause}
          />
          {phase === 'playing' && (
            <TouchControls inputRef={inputRef} onInteract={unlockAudio} />
          )}
        </>
      )}

      {phase === 'paused' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <div className="modal-card">
            <h2 id="pause-title">Paused</h2>
            <p className="modal-sub">
              {mode === 'race'
                ? `Lap ${hud.lap} of ${hud.totalLaps} · ${formatTime(hud.elapsedMs)}`
                : `Free Roam · ${hud.coins}/${hud.totalCoins} coins`}
            </p>
            <div className="modal-actions">
              <button type="button" className="btn-primary" onClick={togglePause}>
                <Play size={17} aria-hidden="true" /> Resume
              </button>
              <button type="button" className="btn-ghost" onClick={() => startGame(mode)}>
                <RotateCcw size={17} aria-hidden="true" /> Restart
              </button>
              <button type="button" className="btn-ghost" onClick={returnToTitle}>
                <Home size={17} aria-hidden="true" /> Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'finished' && result && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="finish-title">
          <div className="modal-card">
            <div className={`medal-pill medal-${result.medal.toLowerCase()}`}>
              <Trophy size={15} aria-hidden="true" /> {result.medal} Medal
            </div>
            <h2 id="finish-title">Finish!</h2>
            {result.isNewRecord && <div className="record-pop">New Best Time!</div>}

            <div className="result-grid">
              <div className="result-stat">
                <span className="hud-label">TOTAL TIME</span>
                <span className="result-val">{formatTime(result.totalMs)}</span>
              </div>
              <div className="result-stat">
                <span className="hud-label">BEST LAP</span>
                <span className="result-val">{formatTime(result.bestLapMs)}</span>
              </div>
              <div className="result-stat">
                <span className="hud-label">COINS</span>
                <span className="result-val">
                  {result.coins}/{result.totalCoins}
                </span>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-primary" onClick={() => startGame('race')}>
                <Flag size={17} aria-hidden="true" /> Race Again
              </button>
              <button type="button" className="btn-ghost" onClick={() => startGame('roam')}>
                <Compass size={17} aria-hidden="true" /> Free Roam
              </button>
              <button type="button" className="btn-ghost" onClick={returnToTitle}>
                <Home size={17} aria-hidden="true" /> Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
