import { Stars } from '@react-three/drei';

/* Restrained, still background stars — no constant motion. */
export function Starfield() {
  return (
    <Stars radius={140} depth={55} count={1500} factor={2} saturation={0} speed={0} />
  );
}
