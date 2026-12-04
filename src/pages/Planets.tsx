import { useShatter } from '../components/ShatterContext';
import { planetPortrait } from '../lib/spaceArt';

const PLANETS = [
  { name: 'Mercury', kind: 'mercury', size: '4,879 km', dist: '57.9M km', temp: '167°C', moons: 0, fact: 'Smallest planet; orbits every 88 days.' },
  { name: 'Venus', kind: 'venus', size: '12,104 km', dist: '108.2M km', temp: '464°C', moons: 0, fact: 'Rotates backward compared to most planets.' },
  { name: 'Earth', kind: 'earth', size: '12,742 km', dist: '149.6M km', temp: '15°C', moons: 1, fact: 'Only known world with liquid surface water and life.' },
  { name: 'Mars', kind: 'mars', size: '6,779 km', dist: '227.9M km', temp: '−65°C', moons: 2, fact: 'Home to Olympus Mons, the solar system\'s tallest volcano.' },
  { name: 'Jupiter', kind: 'jupiter', size: '139,820 km', dist: '778.5M km', temp: '−108°C', moons: 95, fact: 'Gas giant with the Great Red Spot storm.' },
  { name: 'Saturn', kind: 'saturn', size: '116,460 km', dist: '1.43B km', temp: '−138°C', moons: 146, fact: 'Rings made of ice, rock, and dust.' },
  { name: 'Uranus', kind: 'uranus', size: '50,724 km', dist: '2.87B km', temp: '−195°C', moons: 28, fact: 'Spins on its side, nearly perpendicular to its orbit.' },
  { name: 'Neptune', kind: 'neptune', size: '49,244 km', dist: '4.5B km', temp: '−200°C', moons: 16, fact: 'Windiest planet, with supersonic gusts.' },
];

export default function Planets() {
  const { goTo } = useShatter();
  const go = (p: string) => (e: React.MouseEvent) => { e.preventDefault(); goTo(p); };

  return (
    <div className="page">
      <div className="section-head">
        <div className="kicker">Planetary directory</div>
        <h2>Explore the planets</h2>
        <p>Select a world to view its dossier, or head to missions to plan a flight.</p>
      </div>

      <div className="panel" style={{ maxWidth: 960, margin: '0 auto 70px', textAlign: 'center' }}>
        <div style={{ justifyContent: 'center', gap: 14 }}>
          <button className="btn btn-outline" onClick={go('/')}>← Return to the solar system</button>
          <button className="btn btn-primary" onClick={go('/missions')}>Plan a mission ▸</button>
        </div>
      </div>

      <div className="planet-grid">
        {PLANETS.map((p) => (
          <div key={p.name} className="planet-card" onClick={go('/missions')}>
            <img src={planetPortrait(p.kind)} alt={p.name} style={{ width: '100%', height: 200, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--line)', marginBottom: 14 }} />
            <div className="planet-badge">{p.kind.toUpperCase()}</div>
            <h3>{p.name}</h3>
            <div className="planet-meta">
              <span>Ø {p.size}</span>
              <span>☀ {p.dist}</span>
              <span>🌡 {p.temp}</span>
              <span>🌑 {p.moons}</span>
            </div>
            <p style={{ marginTop: 10, fontSize: 14 }}>{p.fact}</p>
            <div style={{ justifyContent: 'flex-end' }}>
              <button className="btn btn-text" onClick={go('/missions')}>Launch mission ▸</button>
            </div>
          </div>
        ))}
      </div>

      <div style={{ height: 80 }} />
    </div>
  );
}
