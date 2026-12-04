import { useShatter } from '../components/ShatterContext';
import { nebulaArt, planetPortrait } from '../lib/spaceArt';

const GALLERY = [
  { label: 'Orion Nebula', art: nebulaArt(400, 500) },
  { label: 'Pillars of Creation', art: nebulaArt(400, 500) },
  { label: 'Earth Rise', art: planetPortrait('earth') },
  { label: 'Martian Dusk', art: planetPortrait('mars') },
  { label: 'Saturn\'s Rings', art: planetPortrait('saturn') },
  { label: 'Deep Field', art: nebulaArt(400, 500) },
];

export default function Gallery() {
  const { goTo } = useShatter();
  const go = (p: string) => (e: React.MouseEvent) => { e.preventDefault(); goTo(p); };

  return (
    <div className="page">
      <div className="section-head">
        <div className="kicker">Deep space gallery</div>
        <h2>Cosmic imagery</h2>
        <p>Procedural renders generated live in the browser — nebulae, planets, and deep-space fields.</p>
      </div>

      <div className="panel" style={{ maxWidth: 960, margin: '0 auto 70px', textAlign: 'center' }}>
        <div style={{ justifyContent: 'center', gap: 14 }}>
          <button className="btn btn-outline" onClick={go('/missions')}>← Missions</button>
          <button className="btn btn-outline" onClick={go('/')}>Return home</button>
        </div>
      </div>

      <div className="gallery-grid">
        {GALLERY.map((item) => (
          <div key={item.label} className="gallery-item" data-label={item.label} onClick={go('/missions')}>
            <img src={item.art} alt={item.label} className="gallery-img" />
          </div>
        ))}
      </div>

      <div style={{ height: 80 }} />
    </div>
  );
}
