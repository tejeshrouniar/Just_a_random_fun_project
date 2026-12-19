import { Camera, Coins, Pause, RotateCcw, Volume2, VolumeX, Flame } from 'lucide-react';
import { formatTime } from './track';
import { Minimap } from './Minimap';
import type { CameraMode, GameMode, GamePhase, HudTelemetry } from './types';

interface GameHUDProps {
  hud: HudTelemetry;
  mode: GameMode;
  phase: GamePhase;
  cameraMode: CameraMode;
  muted: boolean;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onResetCar: () => void;
  onPause: () => void;
}

const CAMERA_LABEL: Record<CameraMode, string> = {
  chase: 'Chase',
  hood: 'Hood',
  top: 'Top',
};

export function GameHUD({
  hud,
  mode,
  phase,
  cameraMode,
  muted,
  onCycleCamera,
  onToggleMute,
  onResetCar,
  onPause,
}: GameHUDProps) {
  return (
    <div className="hud" aria-live="off">
      {/* Top-Left: Lap / Timer / Coins */}
      <div className="hud-top-left">
        {mode === 'race' ? (
          <>
            <div className="hud-pill hud-pill-strong">
              <span className="hud-label">LAP</span>
              <span className="hud-value">
                {hud.lap}
                <span className="hud-sub">/{hud.totalLaps}</span>
              </span>
            </div>
            <div className="hud-pill">
              <span className="hud-label">TIME</span>
              <span className="hud-value hud-mono">{formatTime(hud.elapsedMs)}</span>
            </div>
            <div className="hud-pill">
              <span className="hud-label">GATE</span>
              <span className="hud-value hud-mono">
                {hud.checkpoint}/{hud.totalCheckpoints}
              </span>
            </div>
          </>
        ) : (
          <div className="hud-pill hud-pill-strong">
            <span className="hud-label">MODE</span>
            <span className="hud-value">FREE ROAM</span>
          </div>
        )}
        <div className="hud-pill hud-coin">
          <Coins size={15} strokeWidth={2.2} aria-hidden="true" />
          <span className="hud-value hud-mono">
            {hud.coins}/{hud.totalCoins}
          </span>
        </div>
      </div>

      {/* Top-Right: Quick Actions */}
      <div className="hud-top-right">
        <button
          type="button"
          className="hud-btn"
          onClick={onCycleCamera}
          title="Switch camera (C)"
          aria-label={`Switch camera, current view ${CAMERA_LABEL[cameraMode]}`}
        >
          <Camera size={16} aria-hidden="true" />
          <span>{CAMERA_LABEL[cameraMode]}</span>
        </button>
        <button
          type="button"
          className="hud-btn hud-btn-icon"
          onClick={onResetCar}
          title="Reset car to road (R)"
          aria-label="Reset car to road"
        >
          <RotateCcw size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="hud-btn hud-btn-icon"
          onClick={onToggleMute}
          title={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
        </button>
        <button
          type="button"
          className="hud-btn hud-btn-icon"
          onClick={onPause}
          title="Pause (P / Esc)"
          aria-label="Pause game"
        >
          <Pause size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Center: Countdown / Wrong Way alert */}
      {phase === 'countdown' && (
        <div className="countdown-overlay" aria-live="polite">
          <span key={hud.countdownValue} className="countdown-num">
            {hud.countdownValue > 0 ? hud.countdownValue : 'GO!'}
          </span>
        </div>
      )}

      {phase === 'playing' && hud.wrongWay && (
        <div className="wrong-way-banner" role="alert">
          WRONG WAY
        </div>
      )}

      {/* Bottom-Left: Speedometer + Gear + Nitro Boost bar */}
      <div className="hud-bottom-left">
        <div className="speed-card">
          <div className="speed-row">
            <span className="speed-num">{hud.speedKmh}</span>
            <div className="speed-unit-col">
              <span className="gear-badge">{hud.gear}</span>
              <span className="speed-unit">KM/H</span>
            </div>
          </div>

          <div className="boost-row">
            <Flame size={13} className={hud.isBoosting ? 'flame-active' : 'flame-idle'} aria-hidden="true" />
            <div className="boost-track">
              <div
                className={`boost-fill ${hud.isBoosting ? 'boosting' : ''}`}
                style={{ width: `${hud.boost}%` }}
              />
            </div>
          </div>

          <div className="state-chips">
            {hud.isDrifting && <span className="state-chip chip-drift">DRIFT +NITRO</span>}
            {hud.isBoosting && <span className="state-chip chip-boost">NITRO!</span>}
          </div>
        </div>
      </div>

      {/* Bottom-Right: Live Minimap */}
      <div className="hud-bottom-right">
        <Minimap hud={hud} mode={mode} />
      </div>
    </div>
  );
}
