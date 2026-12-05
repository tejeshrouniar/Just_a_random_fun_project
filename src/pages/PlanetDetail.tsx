import { useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { getPlanet, type PlanetId } from '../data/planets';
import { useReducedMotion } from '../lib/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/* Deep-dive page for a single planet, with scroll-linked fact reveals. */
export default function PlanetDetail() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { reduced } = useReducedMotion();
  const datum = id ? getPlanet(id as PlanetId) : null;
  const headerRef = useRef<HTMLHeadingElement>(null);
  const introRef = useRef<HTMLParagraphElement>(null);
  const factRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    if (reduced) return;
    if (!datum) return;

    const tl = gsap.timeline();
    tl.from(headerRef.current, {
      opacity: 0,
      y: 30,
      duration: 0.8,
      ease: 'power3.out',
    })
      .from(
        introRef.current,
        { opacity: 0, y: 20, duration: 0.6, ease: 'power3.out' },
        '-=0.4'
      );

    datum.facts.forEach((_, i) => {
      const el = factRefs.current[i];
      if (!el) return;
      gsap.from(el, {
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
        opacity: 0,
        y: 30,
        duration: 0.6,
        ease: 'power3.out',
      });
    });

    return () => {
      tl.kill();
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, [reduced, datum]);

  if (!datum) {
    return (
      <section className="planet-detail" aria-label="Planet not found">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="not-found"
        >
          <h2>Planet not found</h2>
          <p>We couldn't find that world in our database.</p>
          <button
            className="btn-secondary"
            onClick={() => navigate('/solar-system')}
          >
            <ArrowLeft size={16} strokeWidth={2} /> Back to solar system
          </button>
        </motion.div>
      </section>
    );
  }

  return (
    <section className="planet-detail" aria-label={`Planet detail: ${datum.name}`}>
      <AnimatePresence>
        {datum && (
          <motion.div
            className="detail-inner"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <div className="detail-nav">
              <Link to="/solar-system" className="back-link" onClick={(e) => { e.preventDefault(); navigate('/solar-system'); }}>
                <ArrowLeft size={16} strokeWidth={2} /> Back to solar system
              </Link>
            </div>

            <div className="detail-header">
              <span className={`detail-dot ${datum.id === 'sun' ? 'sun' : ''}`} />
              <h1 ref={headerRef} className="detail-title">{datum.name}</h1>
            </div>

            <p ref={introRef} className="detail-intro">{datum.intro}</p>

            <div className="detail-stats">
              {[
                { label: 'Diameter', value: datum.diameter },
                { label: 'Distance from the Sun', value: datum.distance },
                { label: 'Length of day', value: datum.day },
                { label: 'Length of year', value: datum.year },
                { label: 'Moons', value: String(datum.moons) },
              ].map((s) => (
                <div key={s.label} className="stat-card">
                  <span className="stat-label">{s.label}</span>
                  <span className="stat-value">{s.value}</span>
                </div>
              ))}
            </div>

            <div className="detail-facts">
              <h2 className="fact-section-title">Key facts</h2>
              <ul className="fact-list">
                {datum.facts.map((fact, i) => (
                  <li
                    key={i}
                    ref={(el) => {
                      factRefs.current[i] = el;
                    }}
                    className="fact-item"
                  >
                    <span className="fact-bullet">▹</span>
                    {fact}
                  </li>
                ))}
              </ul>
            </div>

            <p className="detail-note">
              Diameter, distance, day, and year values are approximate and sourced
              from NASA planetary science factsheets. The 3D planet sizes and orbits
              are visually scaled for readability — they are not to scale.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
