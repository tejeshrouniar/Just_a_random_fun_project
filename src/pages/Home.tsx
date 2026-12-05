import { useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Sun as SunIcon } from 'lucide-react';
import { useReducedMotion } from '../lib/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/* Landing page: hero intro, scaled planet facts, scroll-linked reveals. */
export default function Home() {
  const { reduced } = useReducedMotion();
  const heroRef = useRef<HTMLHeadingElement>(null);
  const introRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (reduced) return;

    const tl = gsap.timeline();
    tl.from(heroRef.current, {
      opacity: 0,
      y: 30,
      duration: 0.8,
      ease: 'power3.out',
    })
      .from(
        introRef.current,
        { opacity: 0, y: 20, duration: 0.6, ease: 'power3.out' },
        '-=0.4'
      )
      .from(
        ctaRef.current,
        { opacity: 0, y: 20, duration: 0.6, ease: 'power3.out' },
        '-=0.3'
      );

    // Scroll-linked reveals for each fact card.
    cardRefs.current.forEach((el) => {
      if (!el) return;
      gsap.from(el, {
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
        opacity: 0,
        y: 40,
        duration: 0.7,
        ease: 'power3.out',
      });
    });

    return () => {
      tl.kill();
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, [reduced]);

  const cards = useCallback(() => [
    { name: 'Mercury', label: 'Smallest planet', pct: 38 },
    { name: 'Mars', label: 'Half of Earth', pct: 53 },
    { name: 'Venus', label: "Nearly Earth's size", pct: 95 },
    { name: 'Earth', label: 'Our home', pct: 100 },
    { name: 'Neptune', label: 'Nearly 4× Earth', pct: 388 },
    { name: 'Uranus', label: 'About 4× Earth', pct: 400 },
    { name: 'Saturn', label: 'About 9× Earth', pct: 945 },
    { name: 'Jupiter', label: 'Largest planet', pct: 1097 },
  ], []);

  return (
    <section className="home" aria-label="Home">
      {/* Hero (overlays the canvas background handled by layout) */}
      <div className="hero">
        <motion.div
          className="hero-badge"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <SunIcon size={14} strokeWidth={1.6} /> Family-friendly · Interactive · Accessible
        </motion.div>
        <h1 ref={heroRef} className="hero-title">
          Explore the <span className="hero-title-accent">solar system</span>
        </h1>
        <p ref={introRef} className="hero-intro">
          An interactive 3D model of our cosmic neighborhood. Select any planet to
          read facts sourced from NASA, or scroll to compare the worlds by size.
        </p>
        <div className="hero-actions">
          <Link
            ref={ctaRef}
            to="/solar-system"
            className="btn-hero"
            aria-label="Open the 3D solar system"
          >
            Start exploring <ArrowRight size={18} strokeWidth={2} />
          </Link>
        </div>
      </div>

      {/* Scroll-linked size comparison section */}
      <div className="compare">
        <h2 className="section-title"> Worlds by size </h2>
        <p className="section-intro">
          Planets are shown in true relative size here (unlike the 3D scene, which
          scales them for readability).
        </p>
        <div className="compare-grid">
          {cards().map((w, i) => (
            <div
              key={w.name}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="compare-card"
            >
              <div className="compare-name">{w.name}</div>
              <div className="compare-bar">
                <div
                  className="compare-fill"
                  style={{ width: `${w.pct}%` }}
                />
              </div>
              <div className="compare-label">{w.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
