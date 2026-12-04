/* Procedural space art — generated on canvas, no external assets needed */

export function nebulaArt(w = 400, h = 500): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#02020a');
  g.addColorStop(0.45, '#120a24');
  g.addColorStop(1, '#050508');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // stars
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.35 + Math.random() * 0.65;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  ctx.globalAlpha = 1;

  // nebula clouds
  const colors = ['#38bdf844', '#818cf844', '#a78bfa44', '#f472b644', '#22d3ee44', '#fb923c44'];
  for (let i = 0; i < 7; i++) {
    const cx = Math.random() * w;
    const cy = Math.random() * h;
    const r = 110 + Math.random() * 260;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, colors[i % colors.length]);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // distant planet hint
  const px = Math.random() * w;
  const py = Math.random() * h;
  const pr = 14 + Math.random() * 26;
  const pgrad = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 0, px, py, pr);
  pgrad.addColorStop(0, 'rgba(255,255,255,0.35)');
  pgrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pgrad;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();

  return c.toDataURL();
}

export function planetPortrait(kind: string, w = 260, h = 260): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const base: Record<string, string> = {
    mercury: '#a5a5a5', venus: '#e3bb76', earth: '#1e6f9e', mars: '#d15f41',
    jupiter: '#d4a373', saturn: '#c9a65c', uranus: '#bbe1e4', neptune: '#5b7dff',
  };
  ctx.fillStyle = base[kind] ?? '#666666';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.42;
  // planet sphere
  const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 0, cx, cy, r);
  grad.addColorStop(0, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, base[kind] ?? '#666666');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // ring for saturn
  if (kind === 'saturn') {
    ctx.strokeStyle = 'rgba(201,166,92,0.55)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.18, r * 1.7, r * 0.45, 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  return c.toDataURL();
}

export function rocketArt(w = 260, h = 320): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const cx = w / 2;
  const baseY = h - 40;

  // glow trail
  const tgrad = ctx.createLinearGradient(cx, baseY - 220, cx, baseY);
  tgrad.addColorStop(0, 'rgba(34,211,238,0)');
  tgrad.addColorStop(1, 'rgba(34,211,238,0.45)');
  ctx.fillStyle = tgrad;
  ctx.beginPath();
  ctx.moveTo(cx - 26, baseY - 220);
  ctx.lineTo(cx + 26, baseY - 220);
  ctx.lineTo(cx + 10, baseY);
  ctx.lineTo(cx - 10, baseY);
  ctx.fill();

  // body
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(cx - 18, baseY - 180, 36, 140, 10);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
  ctx.strokeRect(cx - 18, baseY - 180, 36, 140);

  // nose cone
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(cx - 22, baseY - 180);
  ctx.lineTo(cx, baseY - 212);
  ctx.lineTo(cx + 22, baseY - 180);
  ctx.fill();

  // fins
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.moveTo(cx - 18, baseY - 90); ctx.lineTo(cx - 44, baseY - 50); ctx.lineTo(cx - 18, baseY - 50); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + 18, baseY - 90); ctx.lineTo(cx + 44, baseY - 50); ctx.lineTo(cx + 18, baseY - 50); ctx.fill();

  // engine glow
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath(); ctx.arc(cx, baseY - 42, 9, 0, Math.PI * 2); ctx.fill();

  return c.toDataURL();
}

export function asteroidArt(w = 260, h = 260): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#07070a';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  for (let i = 0; i < 16; i++) {
    const x = cx + (Math.random() - 0.5) * 150;
    const y = cy + (Math.random() - 0.5) * 150;
    const r = 6 + Math.random() * 26;
    ctx.fillStyle = '#7a7a7a';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 2; ctx.stroke();
  }
  return c.toDataURL();
}
