import { createContext, useContext, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';

interface Shard {
  x: number; y: number; rot: number; alpha: number; scale: number;
  vx: number; vy: number; vrot: number;
  homeX: number; homeY: number;
  sx: number; sy: number; sw: number; sh: number;
}

interface ShatterContextValue {
  goTo: (path: string) => Promise<void>;
  busy: boolean;
}

export const ShatterContext = createContext<ShatterContextValue | null>(null);

export function ShatterProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const phaseRef = useRef<'idle' | 'out' | 'in'>('idle');
  const busyRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snapRef = useRef<HTMLCanvasElement | null>(null);
  const shardsRef = useRef<Shard[]>([]);

  const goTo = useCallback(async (path: string) => {
    if (phaseRef.current !== 'idle' || busyRef.current) return;
    busyRef.current = true;
    phaseRef.current = 'out';

    // Full-page snapshot
    let snapshot: HTMLCanvasElement | null = null;
    try {
      const img = await html2canvas(document.body, {
        backgroundColor: null,
        useCORS: true,
        logging: false,
        ignoreElements: (el) =>
          el.id === 'shatter' || el.id === 'flashlight' || el.id === 'loader',
        width: window.innerWidth,
        height: window.innerHeight,
      });
      snapshot = coverCanvas(img, window.innerWidth, window.innerHeight);
    } catch {
      snapshot = blankCover(window.innerWidth, window.innerHeight);
    }
    snapRef.current = snapshot;

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Dense grid covering the ENTIRE screen
    const cols = 30;
    const rows = 20;
    const sw = w / cols;
    const sh = h / rows;
    const cx = w / 2;
    const cy = h / 2;

    const shards: Shard[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dx = c * sw + sw / 2;
        const dy = r * sh + sh / 2;
        const dxFromC = dx - cx;
        const dyFromC = dy - cy;
        const dist = Math.hypot(dxFromC, dyFromC) || 1;
        const push = 0.5 + Math.random() * 0.6;

        shards.push({
          x: dx, y: dy, rot: (Math.random() - 0.5) * 0.6, alpha: 1, scale: 1,
          vx: (dxFromC / dist) * push * (160 + Math.random() * 160),
          vy: (dyFromC / dist) * push * (160 + Math.random() * 160),
          vrot: (Math.random() - 0.5) * 3,
          homeX: dx, homeY: dy,
          sx: c * sw, sy: r * sh, sw, sh,
        });
      }
    }
    shardsRef.current = shards;

    let startTime = performance.now();
    const outDuration = 900;
    const inDuration = 900;

    function frame(now: number) {
      const elapsed = now - startTime;
      const phase = phaseRef.current;

      if (phase === 'out') {
        const t = Math.min(elapsed / outDuration, 1);
        const done = t >= 1;

        for (const s of shards) {
          if (!done) {
            s.vx *= 0.92;
            s.vy *= 0.92;
            s.x += s.vx * (1 / 60);
            s.y += s.vy * (1 / 60);
            s.rot += s.vrot * (1 / 60);
            const travel = Math.hypot(s.x - s.homeX, s.y - s.homeY);
            s.alpha = 1 - Math.min(travel / 900, 0.88);
            s.scale = 1 - Math.min(t / 1.7, 0.45);
          }
        }
        draw(ctx, w, h, shards, snapRef.current);
        if (!done) {
          requestAnimationFrame(frame);
        } else {
          navigate(path);
          requestAnimationFrame(() => {
            requestAnimationFrame(() => beginIn());
          });
        }
        return;
      }

      if (phase === 'in') {
        const done = elapsed >= inDuration;
        for (const s of shards) {
          s.x += (s.homeX - s.x) * 0.2;
          s.y += (s.homeY - s.y) * 0.2;
          s.rot += (0 - s.rot) * 0.2;
          s.scale += (1 - s.scale) * 0.2;
          s.alpha += (1 - s.alpha) * 0.2;
        }
        draw(ctx, w, h, shards, snapRef.current);
        if (!done) {
          requestAnimationFrame(frame);
        } else {
          phaseRef.current = 'idle';
          busyRef.current = false;
          canvas.style.opacity = '0';
          canvas.style.visibility = 'hidden';
          snapRef.current = null;
          shardsRef.current = [];
          ctx.clearRect(0, 0, w, h);
        }
        return;
      }
    }

    function beginIn() {
      phaseRef.current = 'in';
      startTime = performance.now();
      canvas.style.opacity = '1';
      canvas.style.visibility = 'visible';
      requestAnimationFrame(frame);
    }

    canvas.style.opacity = '1';
    canvas.style.visibility = 'visible';
    requestAnimationFrame(frame);
  }, [navigate]);

  const value: ShatterContextValue = { goTo, busy: busyRef.current };

  return (
    <ShatterContext.Provider value={value}>
      {children}
      <canvas ref={canvasRef} id="shatter" style={{ opacity: '0', visibility: 'hidden' }} />
    </ShatterContext.Provider>
  );
}

export function useShatter() {
  const ctx = useContext(ShatterContext);
  if (!ctx) throw new Error('useShatter must be used within ShatterProvider');
  return ctx;
}

function draw(
  ctx: CanvasRenderingContext2D,
  w: number, h: number,
  shards: Shard[],
  snap: HTMLCanvasElement | null,
) {
  ctx.clearRect(0, 0, w, h);
  if (!snap) return;
  ctx.save();
  ctx.globalAlpha = 0.94;
  for (const s of shards) {
    ctx.globalAlpha = s.alpha;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.scale(s.scale, s.scale);
    ctx.drawImage(
      snap,
      s.sx, s.sy, s.sw, s.sh,
      -s.sw / 2, -s.sh / 2, s.sw, s.sh,
    );
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-s.sw / 2, -s.sh / 2, s.sw, s.sh);
    ctx.restore();
  }
  ctx.restore();
}

function coverCanvas(img: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const scale = Math.max(w / img.width, h / img.height);
  const x = (w - img.width * scale) / 2;
  const y = (h - img.height * scale) / 2;
  ctx.fillStyle = '#020205';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
  return c;
}

function blankCover(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#020205');
  grad.addColorStop(1, '#0a0a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  return c;
}
