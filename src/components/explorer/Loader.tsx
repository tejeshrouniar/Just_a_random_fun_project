import { motion } from 'framer-motion';

/* Shown while the WebGL scene and textures initialize. */
export function Loader() {
  return (
    <div className="loader-wrap" aria-label="Loading solar system" aria-busy="true">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{ width: 44, height: 44, borderRadius: '50%', border: '3px solid rgba(34,211,238,0.25)', borderTopColor: '#22d3ee', animation: 'spin 0.8s linear infinite' }}
      />
      <div className="loader-text">Loading solar system</div>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
