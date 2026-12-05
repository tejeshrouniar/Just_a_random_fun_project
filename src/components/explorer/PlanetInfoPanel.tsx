import { motion } from 'framer-motion';
import { getPlanet, type PlanetId } from '../../data/planets';

interface PlanetInfoPanelProps {
  activeId: string | null;
  onClose: () => void;
}

const STATS: Array<{ key: keyof import('../../data/planets').PlanetDatum | 'moons'; label: string }> = [
  { key: 'diameter', label: 'Diameter' },
  { key: 'distance', label: 'Distance from the Sun' },
  { key: 'day', label: 'Length of day' },
  { key: 'year', label: 'Length of year' },
  { key: 'moons', label: 'Moons' },
];

export function PlanetInfoPanel({ activeId, onClose }: PlanetInfoPanelProps) {
  if (!activeId) return null;
  const datum = getPlanet(activeId as PlanetId);

  const wrapClassName = `panel-wrap ${activeId ? 'open' : ''}`;

  return (
    <div className={wrapClassName} role="region" aria-label="Planet information" aria-modal="true">
      <motion.div
        className="panel"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 40 }}
      >
        <div className="panel-header">
          <span className={`panel-dot ${datum.id === 'sun' ? 'sun' : ''}`} />
          <h2 className="panel-name">{datum.name}</h2>
          <button className="panel-close" aria-label="Close planet information" onClick={onClose}>
            ✕
            <span className="sr-only">Close planet information</span>
          </button>
        </div>

        <p className="panel-intro">{datum.intro}</p>

        <div className="panel-section">
          <span className="label">Key facts</span>
          <ul className="fact-list">
            {datum.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>

        <div className="panel-section">
          {STATS.map((s) => {
            const value =
              s.key === 'moons' ? `${datum.moons}` : (datum[s.key as keyof typeof datum] as string);
            return (
              <div key={s.key}>
                <span className="label">{s.label}</span>
                <span className="value">{value}</span>
              </div>
            );
          })}
        </div>

        <p className="panel-note facts-note">
          Diameter, distance, day, and year values are approximate and sourced from NASA planetary
          science factsheets. The 3D planet sizes and orbits are visually scaled for readability —
          they are not to scale.
        </p>
      </motion.div>
    </div>
  );
}

const style = document.createElement('style');
style.textContent = `
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
`;
document.head.appendChild(style);
