import { useEffect, useRef } from 'react';

export default function PourScroll({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    // Stardust pour trail on the right edge
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.right = '0';
    canvas.style.width = '200px';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '8';
    canvas.style.opacity = '0.35';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d')!;
    let width = 0, height = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }
    resize();
    window.addEventListener('resize', resize);

    const drops: Array<{ x: number; y: number; vy: number; size: number; alpha: number }> = [];

    function spawn() {
      if (Math.random() < 0.3) {
        drops.push({
          x: width - 60 + Math.random() * 100,
          y: -10,
          vy: 1.4 + Math.random() * 1.8,
          size: 1 + Math.random() * 2.5,
          alpha: 0.25 + Math.random() * 0.5,
        });
      }
    }

    function loop() {
      spawn();
      ctx.clearRect(0, 0, width, height);
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.vy;
        d.alpha -= 0.006;
        ctx.fillStyle = `rgba(34, 211, 238, ${Math.max(d.alpha, 0)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
        if (d.alpha <= 0 || d.y > height + 20) drops.splice(i, 1);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      document.body.removeChild(canvas);
    };
  }, []);

  return <div ref={containerRef} className="pour-scroll">{children}</div>;
}
