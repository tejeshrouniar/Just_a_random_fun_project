import { useEffect, useRef, useState, useCallback } from 'react';

export default function Flashlight() {
  const [active, setActive] = useState(false);
  const posRef = useRef({ x: 50, y: 50 });

  const move = useCallback((e: MouseEvent) => {
    posRef.current = { x: e.clientX, y: e.clientY };
    document.documentElement.style.setProperty('--fx', `${e.clientX}px`);
    document.documentElement.style.setProperty('--fy', `${e.clientY}px`);
  }, []);

  const toggle = useCallback(() => setActive((a) => !a), []);

  useEffect(() => {
    if (active) {
      document.documentElement.style.setProperty('--fx', `${posRef.current.x}px`);
      document.documentElement.style.setProperty('--fy', `${posRef.current.y}px`);
      window.addEventListener('mousemove', move);
    } else {
      window.removeEventListener('mousemove', move);
    }
    return () => window.removeEventListener('mousemove', move);
  }, [active, move]);

  return (
    <>
      <div id="flashlight" className={active ? 'active' : ''} />
      <div className="flashlight-beam" aria-hidden="true">
        <div className="beam-cone" />
      </div>
      <button
        className={`flashlight-btn ${active ? 'on' : ''}`}
        onClick={toggle}
        aria-label={active ? 'Disable flashlight mode' : 'Enable flashlight mode'}
        aria-pressed={active}
        title={active ? 'Flashlight ON' : 'Flashlight OFF'}
      >
        {active ? '🔦' : '🔦'}
        <span className="sr-only">{active ? 'Disable flashlight mode' : 'Enable flashlight mode'}</span>
      </button>
    </>
  );
}

const style = document.createElement('style');
style.textContent = `
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
`;
document.head.appendChild(style);
