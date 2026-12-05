import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  NavLink,
} from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import SolarSystemExplorer from './components/explorer/SolarSystemExplorer';
import Home from './pages/Home';
import About from './pages/About';
import PlanetDetail from './pages/PlanetDetail';
import { useReducedMotion } from './lib/useReducedMotion';

export const routeVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

const NAV_LINKS: Array<{ to: string; label: string }> = [
  { to: '/', label: 'Home' },
  { to: '/solar-system', label: 'Solar System' },
  { to: '/about', label: 'About' },
];

function TopNav() {
  const { reduced } = useReducedMotion();
  return (
    <nav className="top-nav" aria-label="Main navigation">
      <div className="top-nav-inner">
        <NavLink
          to="/"
          className={({ isActive }) =>
            `brand ${isActive ? 'brand-active' : ''}`
          }
        >
          <span className="brand-mark">☆</span>
          Space Core
        </NavLink>
        <div className="top-nav-links">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `top-nav-link ${isActive ? 'top-nav-link-active' : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <a
            href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/"
            target="_blank"
            rel="noopener noreferrer"
            className="top-nav-link top-nav-link-source"
            aria-label="NASA planetary factsheets (opens in new tab)"
          >
            NASA data
          </a>
        </div>
      </div>
    </nav>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="popLayout">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Home />} />
        <Route path="/solar-system" element={<SolarSystemExplorer />} />
        <Route path="/planet/:id" element={<PlanetDetail />} />
        <Route path="/about" element={<About />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <TopNav />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}
