import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Flame, Wind } from 'lucide-react';
import type { InputState } from './types';

interface TouchControlsProps {
  inputRef: React.MutableRefObject<InputState>;
  onInteract: () => void;
}

export function TouchControls({ inputRef, onInteract }: TouchControlsProps) {
  const bind = (key: keyof InputState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onInteract();
      inputRef.current[key] = true;
    },
    onPointerUp: () => {
      inputRef.current[key] = false;
    },
    onPointerCancel: () => {
      inputRef.current[key] = false;
    },
    onPointerLeave: () => {
      inputRef.current[key] = false;
    },
  });

  return (
    <div className="touch-controls" aria-label="Touch driving controls">
      <div className="touch-group touch-left">
        <button type="button" className="touch-btn" aria-label="Steer left" {...bind('left')}>
          <ArrowLeft size={24} />
        </button>
        <button type="button" className="touch-btn" aria-label="Steer right" {...bind('right')}>
          <ArrowRight size={24} />
        </button>
      </div>

      <div className="touch-group touch-right-grid">
        <div className="touch-row">
          <button type="button" className="touch-btn touch-btn-sm touch-drift" aria-label="Drift" {...bind('drift')}>
            <Wind size={20} />
          </button>
          <button type="button" className="touch-btn touch-btn-sm touch-boost" aria-label="Nitro boost" {...bind('boost')}>
            <Flame size={20} />
          </button>
        </div>
        <div className="touch-row">
          <button type="button" className="touch-btn touch-brake" aria-label="Brake or reverse" {...bind('backward')}>
            <ArrowDown size={22} />
          </button>
          <button type="button" className="touch-btn touch-gas" aria-label="Accelerate" {...bind('forward')}>
            <ArrowUp size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}
