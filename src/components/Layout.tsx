import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Flashlight from './Flashlight';
import { useShatter } from './ShatterContext';

export default function Layout() {
  const location = useLocation();
  const { goTo } = useShatter();

  useEffect(() => {
    const announce = document.getElementById('route-announcer');
    if (announce) announce.textContent = `Navigated to ${location.pathname}`;
  }, [location]);

  const handleLink = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    goTo(path);
  };

  return (
    <div className="app">
      <nav className="nav" aria-label="Main navigation">
        <div className="brand">
          <div className="brand-mark">★</div>
          <div>SPACE<span style={{ color: 'var(--accent)' }}>CORE</span></div>
        </div>

        <div className="nav-links">
          {[
            { path: '/', label: 'Home' },
            { path: '/planets', label: 'Planets' },
            { path: '/missions', label: 'Missions' },
            { path: '/gallery', label: 'Gallery' },
          ].map((item) => (
            <a
              key={item.path}
              className={`nav-item ${location.pathname === item.path || (item.path === '/' && location.pathname === '/') ? 'active' : ''}`}
              href={item.path}
              onClick={handleLink(item.path)}
              aria-current={location.pathname === item.path ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="nav-actions">
          <Flashlight />
        </div>
      </nav>

      <div id="route-announcer" role="status" aria-live="polite" className="sr-only" />
      <main><Outlet /></main>
    </div>
  );
}

const style = document.createElement('style');
style.textContent = `
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
`;
document.head.appendChild(style);
