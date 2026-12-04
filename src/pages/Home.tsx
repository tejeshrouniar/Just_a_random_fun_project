import { Link, useLocation } from 'react-router-dom';
import { useShatter } from '../components/ShatterContext';
import SolarSystem from '../components/SolarSystem';
import { planetPortrait } from '../lib/spaceArt';

const PLANETS = [
  { name: 'Mercury', kind: 'mercury', one: 'Scorched, cratered, fastest around the Sun.' },
  { name: 'Venus', kind: 'venus', one: 'Thick, toxic world hotter than Mercury.' },
  { name: 'Earth', kind: 'earth', one: 'Our blue home — oceans, life, one moon.' },
  { name: 'Mars', kind: 'mars', one: 'The red planet, tallest volcano in the system.' },
  { name: 'Jupiter', kind: 'jupiter', one: 'Giant of swirling storms and many moons.' },
  { name: 'Saturn', kind: 'saturn', one: 'Famous for its vast, icy rings.' },
  { name: 'Uranus', kind: 'uranus', one: 'Ice giant spinning on its side.' },
  { name: 'Neptune', kind: 'neptune', one: 'Deep blue winds at the system edge.' },
];

export default function Home() {
  const { goTo } = useShatter();
  const go = (p: string) => (e: React.MouseEvent) => { e.preventDefault(); goTo(p); };

  return (
    <div className="page">
      <div className="hero">
        <div className="hero-canvas-wrap" style={{ position: 'absolute', inset: 0, zIndex: 1, opacity: 0.9 }}>
          <SolarSystem />
        </div>
        <div className="hero-ring" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-eyebrow">SPACE CORE · SOLAR SYSTEM</div>
          <h1>Explore the <span style={{ color: 'var(--accent)' }}>Cosmos</span></h1>
          <p>
            Fly through a real 3D solar system with orbiting planets, an asteroid belt, and a patrol rocket.
            Glass-shatter navigation, flashlight mode, and smooth scrolling.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary" onClick={go('/planets')}>
              Visit the Planets ▸
            </button>
            <button className="btn btn-outline" onClick={go('/missions')}>
              Missions ▸
            </button>
          </div>
        </div>
      </div>

      <div className="section-head">
        <div className="kicker">Orbiting bodies</div>
        <h2>Eight worlds, one star</h2>
        <p>From Mercury's scorched surface to Neptune's deep blue winds. Click any planet to open its full dossier.</p>
      </div>

      <div className="planet-grid">
        {PLANETS.map((p) => (
          <div key={p.name} className="planet-card" onClick={go('/planets')}>
            <img src={planetPortrait(p.kind)} alt={p.name} style={{ width: '100%', height: 170, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--line)', marginBottom: 0 }} />
            <div className="planet-badge">{p.name.toUpperCase()}</div>
            <h3>{p.name}</h3>
            <p>{p.one}</p>
            <div className="planet-meta">
              <span>SOLAR</span>
              <span>{p.name.toUpperCase()}</span>
            </div>
          </div>
        ))}
      </div>

      <div style={{ height: 100 }} />
    </div>
  );
}
