import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import { SolarSystemScene } from './SolarSystemScene';
import { PlanetNavigator } from './PlanetNavigator';
import { PlanetInfoPanel } from './PlanetInfoPanel';
import { Loader } from './Loader';
import { WebGLFallback } from './WebGLFallback';
import { MotionToggle } from './MotionToggle';
import { planetsOnly, getPlanet, type PlanetId } from '../../data/planets';
import { useReducedMotion } from '../../lib/useReducedMotion';

/* Checks whether the browser can create a WebGL rendering context. */
function webglAvailable(): boolean {
  const canvas = document.createElement('canvas');
  try {
    return !!(
      canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

const ALL_IDS: PlanetId[] = ['sun', ...planetsOnly.map((p) => p.id)];

export default function SolarSystemExplorer() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const panelOpen = useRef(false);
  const [fbx, setFbx] = useState<THREE.Group | null>(null);
  const { reduced, motion: motionSetting, setMotion } = useReducedMotion();

  useEffect(() => {
    setWebgl(webglAvailable());
  }, []);

  // Load GLTF outside Canvas context (raw Three.js loader — works anywhere).
  useEffect(() => {
    new GLTFLoader().load(
      '/models/solar_system/scene.gltf',
      (gltf) => {
        setFbx(gltf.scene);
      },
      undefined,
      (err) => {
        console.error('GLTFLoader error:', err);
      }
    );
  }, []);

  const loading = webgl === null || fbx === null;

  const handleSelect = useCallback((id: string) => {
    setActiveId(id);
    panelOpen.current = true;
  }, []);

  const handleOverview = useCallback(() => {
    setActiveId(null);
    panelOpen.current = false;
  }, []);

  if (loading) return <Loader />;
  if (!webgl) return <WebGLFallback />;

  const datum = activeId ? getPlanet(activeId as PlanetId) : null;

  return (
    <section className="explorer" aria-label="Solar system explorer">
      <div className="canvas-wrap">
        <SolarSystemScene
          selectedId={activeId}
          onSelect={handleSelect}
          onOverview={handleOverview}
          reduced={reduced}
          gltf={fbx}
        />
      </div>

      <PlanetNavigator activeId={activeId} onSelect={handleSelect} />

      {datum && (
        <PlanetInfoPanel activeId={activeId} onClose={handleOverview} />
      )}

      <AnimatePresence>
        {activeId !== null && (
          <motion.div
            className="overview-bar"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <button
              className="btn-overview"
              aria-label={`Return to full system view from ${datum?.name}`}
              onClick={handleOverview}
            >
              <span>←</span> Overview — full system
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <MotionToggle />
      {motionSetting === 'auto' && typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches && (
        <div className="reduced-banner">
          <span role="img" aria-label="reduced motion">🌙</span>
          Reduced motion is on — animations are paused. You can change this in settings.
        </div>
      )}
    </section>
  );
}
