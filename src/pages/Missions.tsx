import { useShatter } from '../components/ShatterContext';
import { rocketArt, asteroidArt, nebulaArt } from '../lib/spaceArt';

const MISSIONS = [
  {
    title: 'Artemis Pathfinder', tag: 'LUNAR', img: rocketArt(),
    blurb: 'Return to the Moon\'s south pole. Deploy the gateway station and survey water-ice deposits in shadowed craters.',
    stats: ['Duration: 30 days', 'Crew: 4', 'Target: Shackleton Crater'],
  },
  {
    title: 'Red Horizon', tag: 'MARS', img: rocketArt(),
    blurb: 'First crewed Mars transit. Land in Valles Marineris, deploy a surface habitat, and begin in-situ resource tests.',
    stats: ['Duration: 210 days', 'Crew: 6', 'Target: Valles Marineris'],
  },
  {
    title: 'Belt Survey', tag: 'ASTEROID', img: asteroidArt(),
    blurb: 'Map the main asteroid belt between Mars and Jupiter. Catalog composition and identify mining candidates.',
    stats: ['Duration: 4 years', 'Crew: Autonomous', 'Targets: 312 asteroids'],
  },
  {
    title: 'Europa Dive', tag: 'MOON', img: rocketArt(),
    blurb: 'Penetrate Europa\'s ice shell with a cryobot to search the subsurface ocean for signs of life.',
    stats: ['Duration: 6 years', 'Crew: Robotic', 'Target: Europa ocean'],
  },
  {
    title: 'Saturn Rings', tag: 'GAS GIANT', img: nebulaArt(260, 320),
    blurb: 'Thread Cassini\'s gap. Study Saturn\'s ring dynamics up close and fly by Titan\'s methane lakes.',
    stats: ['Duration: 7 years', 'Crew: 3', 'Targets: Saturn, Titan'],
  },
  {
    title: 'Neptune Drift', tag: 'DEEP SPACE', img: nebulaArt(260, 320),
    blurb: 'Reach the ice giants. Deploy an atmospheric probe into Neptune and trace Triton\'s geysers.',
    stats: ['Duration: 12 years', 'Crew: Robotic', 'Targets: Neptune, Triton'],
  },
];

export default function Missions() {
  const { goTo } = useShatter();
  const go = (p: string) => (e: React.MouseEvent) => { e.preventDefault(); goTo(p); };

  return (
    <div className="page">
      <div className="section-head">
        <div className="kicker">Flight deck</div>
        <h2>Active missions</h2>
        <p>Current and planned deep-space flights from the Space Core launch complex.</p>
      </div>

      <div className="panel" style={{ maxWidth: 960, margin: '0 auto 70px', textAlign: 'center' }}>
        <div style={{ justifyContent: 'center', gap: 14 }}>
          <button className="btn btn-outline" onClick={go('/planets')}>← Planetary directory</button>
          <button className="btn btn-text" onClick={go('/gallery')}>View mission gallery</button>
        </div>
      </div>

      <div className="mission-grid">
        {MISSIONS.map((m) => (
          <div key={m.title} className="mission-card">
            <div className="mission-head">
              <div className="mission-tag">{m.tag}</div>
              <img src={m.img} alt={m.title} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--line)' }} />
            </div>
            <h3>{m.title}</h3>
            <p>{m.blurb}</p>
            <div className="mission-stat">
              {m.stats.map((s) => <span key={s}>{s}</span>)}
            </div>
          </div>
        ))}
      </div>

      <div style={{ height: 80 }} />
    </div>
  );
}
