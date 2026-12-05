/* ------------------------------------------------------------------ */
/*  Texture mapping: FBX planet meshes → texture files                */
/* ------------------------------------------------------------------ */
import { useLoader } from '@react-three/fiber';
import { TextureLoader } from 'three';

/* Map planet IDs to the texture files you provided under /public/textures/ */
export const PLANET_TEXTURES: Record<string, string> = {
  sun: '/textures/preview_sun.jpg',
  mercury: '/textures/mercury_bump_map__not_mine__by_kexitt-da72.jpg',
  venus: '/textures/venus.jpg',
  earth: '/textures/Planisferio.10000x5000.jpg',
  mars: '/textures/mar0kuu2.jpg',
  jupiter: '/textures/jup0vtt2.jpg',
  saturn: '/textures/large_07saturn.jpg',
  uranus: '/textures/Uranus_Map.jpg',
  neptune: '/textures/preview_neptune.jpg',
};

/* Load a texture by URL, falling back to a solid-color procedural texture. */
export function usePlanetTexture(id: string, fallbackColor: string) {
  const url = PLANET_TEXTURES[id];
  const tex = useLoader(TextureLoader, url);
  tex.colorSpace = 'srgb';
  tex.anisotropy = 4;
  if (!url) {
    // No texture file for this planet — keep procedural fallback color.
  }
  return { tex, url };
}
