import { Flag, Compass, Trophy } from 'lucide-react';
import { formatTime, TOTAL_LAPS } from './track';
import type { GameMode } from './types';

interface TitleOverlayProps {
  bestRaceMs: number | null;
  onStart: (mode: GameMode) => void;
}

export function TitleOverlay({ bestRaceMs, onStart }: TitleOverlayProps) {
  return (
    <div className="title-overlay">
      <div className="title-panel">
        <div className="title-kicker">3D Street Arcade</div>
        <h1 className="title-heading">CITY DRIFT</h1>
        <p className="title-sub">
          Drift tight city corners, hit nitro boost pads, collect gold coins, and race around the
          downtown block.
        </p>

        {bestRaceMs !== null && (
          <div className="record-badge">
            <Trophy size={14} aria-hidden="true" />
            Best {TOTAL_LAPS}-lap race: <strong>{formatTime(bestRaceMs)}</strong>
          </div>
        )}

        <div className="title-actions">
          <button type="button" className="btn-primary" onClick={() => onStart('race')}>
            <Flag size={18} strokeWidth={2.2} aria-hidden="true" />
            Play Race ({TOTAL_LAPS} Laps)
          </button>
          <button type="button" className="btn-ghost" onClick={() => onStart('roam')}>
            <Compass size={18} strokeWidth={2.1} aria-hidden="true" />
            Free Roam
          </button>
        </div>

        <div className="controls-strip" aria-label="Keyboard controls">
          <span className="ctrl-chip"><kbd>WASD</kbd> / <kbd>Arrows</kbd> Drive</span>
          <span className="ctrl-chip"><kbd>Space</kbd> Drift</span>
          <span className="ctrl-chip"><kbd>Shift</kbd> Nitro</span>
          <span className="ctrl-chip"><kbd>C</kbd> Camera</span>
          <span className="ctrl-chip"><kbd>R</kbd> Reset</span>
        </div>
      </div>
    </div>
  );
}
