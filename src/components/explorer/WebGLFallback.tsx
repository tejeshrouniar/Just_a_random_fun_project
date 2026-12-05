import { motion } from 'framer-motion';

export function WebGLFallback() {
  return (
    <div className="webgl-fallback">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ maxWidth: 560 }}
      >
        <h2>WebGL not available</h2>
        <p>
          The 3D solar system requires WebGL, which isn't supported by this browser or device.
        </p>
        <button
          className="btn btn-primary"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </motion.div>
    </div>
  );
}
