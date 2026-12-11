'use client';

import { useEffect, useRef, useState } from 'react';

interface TrailPoint {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  size: number;
  isSplash?: boolean;
  vx?: number;
  vy?: number;
}

const BRUSH_SRC = '/cursor/Gemini_Generated_Image_3s7bia3s7bia3s7b%20(1).png';
const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], summary, label[for], [data-clickable="true"]';
const TEXT_INPUT_SELECTOR = 'input, textarea, select, [contenteditable="true"]';

export function BrushCursor() {
  const [enabled, setEnabled] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const brushRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer =
      window.matchMedia('(pointer: fine)').matches ||
      window.matchMedia('(any-pointer: fine)').matches;
    if (!finePointer) return;

    setEnabled(true);
    document.documentElement.classList.add('has-brush-cursor');

    return () => {
      document.documentElement.classList.remove('has-brush-cursor');
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const brushEl = brushRef.current;
    if (!canvas || !brushEl) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const points: TrailPoint[] = [];
    const pointer = {
      x: -200,
      y: -200,
      lastX: -200,
      lastY: -200,
      visible: false,
      pressing: false,
      interactive: false,
      overTextInput: false,
      tilt: 0,
      targetTilt: 0,
    };

    const getBrandRgb = () => {
      const style = getComputedStyle(document.documentElement);
      const rgb = style.getPropertyValue('--color-primario-rgb').trim();
      return rgb || '230, 134, 0';
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

      const x = e.clientX;
      const y = e.clientY;
      const target = e.target as Element | null;

      pointer.overTextInput = Boolean(target?.closest(TEXT_INPUT_SELECTOR));
      pointer.interactive = !pointer.overTextInput && Boolean(target?.closest(INTERACTIVE_SELECTOR));

      if (!pointer.visible) {
        pointer.x = x;
        pointer.y = y;
        pointer.lastX = x;
        pointer.lastY = y;
        pointer.visible = true;
      }

      const dx = x - pointer.lastX;
      const dy = y - pointer.lastY;
      const dist = Math.hypot(dx, dy);

      pointer.x = x;
      pointer.y = y;
      pointer.targetTilt = Math.max(-18, Math.min(18, dx * 0.45));

      if (!pointer.overTextInput && dist > 3) {
        points.push({
          x,
          y,
          age: 0,
          maxAge: 0.48,
          size: Math.min(11, Math.max(3.5, 4 + dist * 0.14)),
        });
        if (points.length > 48) {
          points.splice(0, points.length - 48);
        }
        pointer.lastX = x;
        pointer.lastY = y;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pointer.pressing = true;
      if (pointer.overTextInput) return;

      // Pequeña salpicadura artística de pintura al hacer clic
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
        const speed = 28 + Math.random() * 55;
        points.push({
          x: e.clientX,
          y: e.clientY,
          age: 0,
          maxAge: 0.42 + Math.random() * 0.18,
          size: 3 + Math.random() * 3.5,
          isSplash: true,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
        });
      }
    };

    const handlePointerUp = () => {
      pointer.pressing = false;
    };

    const handlePointerLeave = () => {
      pointer.visible = false;
      pointer.pressing = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // 1. Actualizar posición y gesto del pincel
      pointer.tilt += (pointer.targetTilt - pointer.tilt) * Math.min(1, dt * 12);
      pointer.targetTilt *= Math.pow(0.86, dt * 60);

      if (pointer.visible && !pointer.overTextInput) {
        const scale = pointer.pressing ? 0.9 : pointer.interactive ? 1.12 : 1;
        const clickDip = pointer.pressing ? -14 : pointer.interactive ? -6 : 0;
        const rot = pointer.tilt + clickDip;
        brushEl.style.opacity = '1';
        brushEl.style.transform = `translate3d(${(pointer.x - 3).toFixed(1)}px, ${(pointer.y - 3).toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${scale})`;
      } else {
        brushEl.style.opacity = '0';
      }

      // 2. Dibujar el rastro de acuarela/pincelada con el color primario dinámico de la API
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (points.length > 0) {
        const rgb = getBrandRgb();
        const ribbon: TrailPoint[] = [];

        for (let i = points.length - 1; i >= 0; i--) {
          const p = points[i];
          p.age += dt;
          if (p.age >= p.maxAge) {
            points.splice(i, 1);
            continue;
          }
          if (p.isSplash) {
            p.x += (p.vx || 0) * dt;
            p.y += (p.vy || 0) * dt;
            p.vx = (p.vx || 0) * Math.pow(0.9, dt * 60);
            p.vy = (p.vy || 0) * Math.pow(0.9, dt * 60);
          } else {
            ribbon.push(p);
          }
        }

        // Trazo continuo suave del pincel
        ribbon.reverse();
        for (let i = 1; i < ribbon.length; i++) {
          const prev = ribbon[i - 1];
          const curr = ribbon[i];
          const life = 1 - curr.age / curr.maxAge;
          const alpha = life * life * 0.42;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, curr.size * life);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }

        // Gotas sutiles al hacer clic
        for (let i = 0; i < points.length; i++) {
          const p = points[i];
          if (!p.isSplash) continue;
          const life = 1 - p.age / p.maxAge;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1, p.size * life), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${(life * 0.6).toFixed(3)})`;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-[9998] pointer-events-none"
      />
      <div
        ref={brushRef}
        aria-hidden="true"
        className="fixed top-0 left-0 z-[9999] pointer-events-none select-none will-change-transform"
        style={{
          opacity: 0,
          transformOrigin: '4% 4%',
          transition: 'opacity 140ms ease',
        }}
      >
        <img
          src={BRUSH_SRC}
          alt=""
          draggable={false}
          className="block w-[42px] h-auto drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)]"
        />
      </div>
    </>
  );
}

