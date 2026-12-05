import { motion } from 'framer-motion';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { Sun, Moon, Clock } from 'lucide-react';

const LABELS: Record<string, string> = {
  auto: 'Follow system',
  reduce: 'Reduce motion',
  allow: 'Allow motion',
};

const ICONS: Record<string, any> = {
  auto: Sun,
  reduce: Moon,
  allow: Clock,
};

/**
 * User-controlled motion preference toggle.
 * Persists to localStorage and overrides the OS prefers-reduced-motion setting.
 */
export function MotionToggle() {
  const { reduced, motion, setMotion, mounted } = useReducedMotion();

  if (!mounted) return null;

  const next =
    motion === 'auto' ? 'reduce' : motion === 'reduce' ? 'allow' : 'auto';

  const Icon = ICONS[motion] || Sun;

  return (
    <button
      className="motion-toggle"
      role="switch"
      aria-checked={reduced}
      aria-label={`Motion: ${LABELS[next]} (currently ${reduced ? 'reduced' : 'allowed'})`}
      onClick={() => setMotion(next)}
      title="Toggle reduced motion"
    >
      <Icon size={16} strokeWidth={1.8} />
      <span className="motion-label">{reduced ? 'Reduced motion on' : 'Motion on'}</span>
    </button>
  );
}
