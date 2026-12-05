/* ------------------------------------------------------------------ */
/*  Procedural planet textures (canvas-generated, no network loads)   */
/* ------------------------------------------------------------------ */
import * as THREE from 'three';

const BASE: Record<string, string> = {
  mercury: '#a5a5a5', venus: '#e3bb76', earth: '#1e6f9e', mars: '#d15f41',
  jupiter: '#d4a373', saturn: '#c9a65c', uranus: '#bbe1e4', neptune: '#5b7dff',
  sun: '#ffd24a',
};

function noiseBlob(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, seed: number) {
  ctx.beginPath();
  const count = 7 + (seed % 5);
  for (let i = 0; i <= count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const r = radius * (0.75 + 0.5 * Math.sin(seed * 7 + i * 2.3 + Math.sin(i)));
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function planetTexture(kind: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d')!;
  const base = BASE[kind] ?? '#666666';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const cx = 256, cy = 256;

  if (kind === 'earth') {
    ctx.fillStyle = '#4c9a2a';
    for (let i = 0; i < 14; i++) {
      const nx = 80 + Math.random() * 352, ny = 80 + Math.random() * 352, r = 45 + Math.random() * 70;
      noiseBlob(ctx, nx, ny, r, i); ctx.fill();
    }
    ctx.fillStyle = '#e6f3ff';
    ctx.beginPath(); ctx.arc(cx, 34, 44, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, 512 - 34, 44, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'mars') {
    ctx.fillStyle = '#8b3a2a';
    for (let i = 0; i < 16; i++) {
      const nx = 60 + Math.random() * 392, ny = 60 + Math.random() * 392;
      noiseBlob(ctx, nx, ny, 40 + Math.random() * 60, i * 3 + 1); ctx.fill();
    }
    ctx.fillStyle = '#a64a2e';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.ellipse(120 + i * 60, 150 + i * 40, 50, 30, Math.random(), 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'jupiter') {
    for (let i = 0; i < 512; i += 26) {
      ctx.fillStyle = i % 52 < 26 ? '#c99a76' : '#e8c498';
      ctx.fillRect(0, i, 512, 20 + Math.random() * 8);
    }
    ctx.fillStyle = 'rgba(80, 50, 40, 0.35)';
    ctx.beginPath(); ctx.ellipse(340, 180, 60, 45, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'saturn') {
    ctx.fillStyle = '#d9c07e';
    for (let i = 0; i < 512; i += 22) {
      ctx.fillStyle = i % 44 < 22 ? '#e6d4a0' : '#b8934c';
      ctx.fillRect(0, i, 512, 14 + Math.random() * 6);
    }
  } else if (kind === 'uranus') {
    ctx.fillStyle = '#aee0e6';
    for (let i = 0; i < 512; i += 30) {
      ctx.fillStyle = i % 60 < 30 ? '#cbeef0' : '#99cfd6';
      ctx.fillRect(0, i, 512, 18);
    }
  } else if (kind === 'neptune') {
    ctx.fillStyle = '#4a6be8';
    for (let i = 0; i < 512; i += 24) {
      ctx.fillStyle = i % 48 < 24 ? '#6c8eff' : '#3a56c9';
      ctx.fillRect(0, i, 512, 16 + Math.random() * 6);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(360, 150, 38, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'venus') {
    ctx.fillStyle = '#f2c97e';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath(); ctx.arc(100 + Math.random() * 312, 100 + Math.random() * 312, 25 + Math.random() * 45, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'sun') {
    ctx.fillStyle = '#ffd24a';
    for (let i = 0; i < 512; i += 20) {
      ctx.fillStyle = i % 40 < 20 ? '#ffe066' : '#f5a623';
      ctx.fillRect(0, i, 512, 14 + Math.random() * 6);
    }
    ctx.fillStyle = 'rgba(255, 200, 60, 0.25)';
    for (let i = 0; i < 14; i++) {
      const nx = 40 + Math.random() * 432, ny = 40 + Math.random() * 432;
      ctx.beginPath(); ctx.arc(nx, ny, 10 + Math.random() * 30, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#7a7a7a';
    for (let i = 0; i < 30; i++) {
      const nx = 40 + Math.random() * 432, ny = 40 + Math.random() * 432, r = 6 + Math.random() * 22;
      ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  return new THREE.CanvasTexture(c);
}

export function hex(num: number) {
  return `#${num.toString(16).padStart(6, '0')}`;
}
