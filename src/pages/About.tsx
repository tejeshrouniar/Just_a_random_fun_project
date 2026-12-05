import { motion } from 'framer-motion';
import { useReducedMotion } from '../lib/useReducedMotion';

/* About page: how the model was made, data sources, accessibility statement. */
export default function About() {
  const { reduced, motion: motionSetting, setMotion } = useReducedMotion();

  return (
    <section className="about" aria-label="About">
      <motion.div
        className="about-inner"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.6 }}
      >
        <h1 className="page-title">About Space Core</h1>
        <p className="page-lead">
          Space Core is a family-friendly, educational exploration of the solar
          system built with React, Three.js, and React Three Fiber.
        </p>

        <div className="about-grid">
          <div className="about-card">
            <h2>How it works</h2>
            <p>
              The 3D scene renders the Sun and planets with procedurally generated
              textures (no external image downloads). Planets orbit at visually
              scaled speeds and sizes so the inner worlds remain visible next to the
              gas giants — the model is <strong>not to scale</strong>, by design.
            </p>
          </div>
          <div className="about-card">
            <h2>Data sources</h2>
            <p>
              Facts and figures are approximate and sourced from NASA planetary
              science factsheets (NSSDCA) and NASA Science. Diameter, distance, day,
              and year values are rounded for readability.
            </p>
          </div>
          <div className="about-card">
            <h2>Accessibility</h2>
            <p>
              Every planet can be selected by keyboard or touch. The site respects
              your operating system's <strong>prefers-reduced-motion</strong> setting,
              and you can override it with the motion toggle in the bottom-right
              corner. All text meets WCAG AA contrast and supports up to 200% browser
              zoom.
            </p>
          </div>
          <div className="about-card">
            <h2>Tech stack</h2>
            <ul className="tech-list">
              <li>React + React Router</li>
              <li>Three.js &amp; React Three Fiber</li>
              <li>Motion (Framer Motion) — UI transitions</li>
              <li>GSAP + ScrollTrigger — scroll animations</li>
              <li>Tailwind-style CSS (custom properties)</li>
            </ul>
          </div>
        </div>

        <div className="motion-pref">
          <h2>Motion preference</h2>
          <p>
            Current setting: <strong>{motionSetting}</strong>. {' '}
            {reduced ? 'Animations are reduced.' : 'Animations are enabled.'}
          </p>
          <button
            className="btn-secondary"
            onClick={() =>
              setMotion(
                motionSetting === 'auto'
                  ? 'reduce'
                  : motionSetting === 'reduce'
                    ? 'allow'
                    : 'auto'
              )
            }
          >
            Change motion setting
          </button>
        </div>
      </motion.div>
    </section>
  );
}
