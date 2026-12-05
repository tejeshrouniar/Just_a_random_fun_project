import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getPlanet, planetsOnly, type PlanetId } from '../../data/planets';

interface PlanetNavigatorProps {
  activeId: string | null;
  onSelect: (id: string) => void;
}

const ALL: PlanetId[] = ['sun', ...planetsOnly.map((p) => p.id)];

export function PlanetNavigator({ activeId, onSelect }: PlanetNavigatorProps) {
  const listRef = useRef<HTMLUListElement>(null);

  // Move focus into the navigator when it mounts (supports keyboard exploration).
  useEffect(() => {
    const first = listRef.current?.querySelector<HTMLElement>('[role="button"]:first-child');
    if (first && !document.activeElement?.closest('.navigator')) first.focus();
  }, []);

  const handleKey = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(id);
    }
  };

  return (
    <nav className="navigator" aria-label="Solar system navigator">
      <div className="navigator-title">Solar system</div>
      <ul className="nav-list" ref={listRef}>
        {ALL.map((id) => {
          const datum = getPlanet(id);
          const isActive = activeId === id;
          return (
            <motion.li
              key={id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
            >
              <button
                className={`nav-item ${datum.id === 'sun' ? 'sun' : ''} ${isActive ? 'active' : ''} kbd`}
                role="button"
                aria-pressed={isActive}
                aria-label={isActive ? `${datum.name}, selected` : `Select ${datum.name}`}
                onClick={(e) => { e.preventDefault(); onSelect(id); }}
                onKeyDown={(e) => handleKey(e, id)}
                style={{ backgroundColor: isActive ? 'rgba(34,211,238,0.12)' : 'transparent' }}
              >
                <span className="dot" style={{ backgroundColor: datum.color }} />
                {datum.name}
              </button>
            </motion.li>
          );
        })}
      </ul>
      <AnimatePresence>
        {activeId !== null && (
          <motion.button
            className="nav-item"
            role="button"
            aria-label="Return to full system view"
            onClick={(e) => { e.preventDefault(); onSelect('sun'); }}
            style={{ marginTop: 10 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            Overview
          </motion.button>
        )}
      </AnimatePresence>
    </nav>
  );
}
