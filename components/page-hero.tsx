'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { api, resolveInstitutionLogo, utils } from '@/lib/api';

interface PageHeroProps {
  title: string;
  breadcrumb: string;
  colors: {
    primario: string;
    secundario: string;
    terciario: string;
  };
}

type HeroVariant = 'shapes' | 'clear-cover';
type TransitionMode = 'slide' | 'zoom' | 'wipe' | 'pan';

const TRANSITION_MODES: TransitionMode[] = ['slide', 'zoom', 'wipe', 'pan'];

interface GeoShape {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  va: number;
  kind: 'circle' | 'square' | 'triangle' | 'diamond' | 'hex';
  colorIdx: 0 | 1 | 2;
  filled: boolean;
}

function GeometricPhysicsCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const kinds: GeoShape['kind'][] = ['circle', 'square', 'triangle', 'diamond', 'hex'];
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let shapes: GeoShape[] = [];

    const readPalette = (): [string, string, string] => {
      const style = getComputedStyle(document.documentElement);
      const p = style.getPropertyValue('--brand-primary').trim() || '#e68600';
      const s = style.getPropertyValue('--brand-secondary').trim() || '#a75c06';
      const t = style.getPropertyValue('--brand-primary-light').trim() || '#f4c17a';
      return [p, s, t];
    };

    const spawnShapes = (w: number, h: number) => {
      const count = w < 640 ? 12 : 20;
      shapes = Array.from({ length: count }, (_, idx) => {
        const r = 13 + (idx % 4) * 6;
        return {
          x: r + Math.random() * Math.max(40, w - r * 2),
          y: -r - Math.random() * (h * 1.4),
          vx: (Math.random() - 0.5) * 90,
          vy: 40 + Math.random() * 80,
          r,
          angle: Math.random() * Math.PI * 2,
          va: (Math.random() - 0.5) * 2.8,
          kind: kinds[idx % kinds.length],
          colorIdx: (idx % 3) as 0 | 1 | 2,
          filled: idx % 3 !== 0,
        };
      });
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(300, rect.width);
      height = Math.max(160, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shapes.length === 0) spawnShapes(width, height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const drawShape = (s: GeoShape, color: string) => {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.beginPath();

      if (s.kind === 'circle') {
        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
      } else if (s.kind === 'square') {
        ctx.rect(-s.r * 0.82, -s.r * 0.82, s.r * 1.64, s.r * 1.64);
      } else if (s.kind === 'diamond') {
        ctx.moveTo(0, -s.r);
        ctx.lineTo(s.r * 0.85, 0);
        ctx.lineTo(0, s.r);
        ctx.lineTo(-s.r * 0.85, 0);
        ctx.closePath();
      } else if (s.kind === 'triangle') {
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
          const px = Math.cos(a) * s.r;
          const py = Math.sin(a) * s.r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * s.r;
          const py = Math.sin(a) * s.r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }

      if (s.filled) {
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.78;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();
    };

    let rafId = 0;
    let lastTime = performance.now();
    const GRAVITY = 420;
    const BOUNCE = 0.68;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      const palette = readPalette();

      // 1. Gravedad, paredes y rebote en el suelo
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        s.vy += GRAVITY * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.angle += s.va * dt;

        if (s.x - s.r < 0) {
          s.x = s.r;
          s.vx = Math.abs(s.vx) * 0.85;
        } else if (s.x + s.r > width) {
          s.x = width - s.r;
          s.vx = -Math.abs(s.vx) * 0.85;
        }

        if (s.y + s.r > height - 2) {
          s.y = height - 2 - s.r;
          if (Math.abs(s.vy) > 45) {
            s.vy = -Math.abs(s.vy) * BOUNCE;
            s.vx *= 0.96;
            s.va += s.vx * 0.015;
          } else {
            // Cada cierto tiempo vuelve a lanzar suavemente una figura desde arriba para mantener vida
            if (Math.random() < 0.008) {
              s.y = -s.r - 12;
              s.x = s.r + Math.random() * Math.max(40, width - s.r * 2);
              s.vy = 50 + Math.random() * 60;
              s.vx = (Math.random() - 0.5) * 90;
            } else {
              s.vy = 0;
              s.vx *= 0.94;
              s.va *= 0.92;
            }
          }
        }
      }

      // 2. Colisiones elásticas entre figuras geométricas
      for (let i = 0; i < shapes.length; i++) {
        const a = shapes[i];
        for (let j = i + 1; j < shapes.length; j++) {
          const b = shapes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;

          if (dist > 0.001 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const impulse = -(1 + 0.72) * velAlongNormal * 0.5;
              a.vx -= impulse * nx;
              a.vy -= impulse * ny;
              b.vx += impulse * nx;
              b.vy += impulse * ny;
              a.va -= (nx * 1.4 - ny * 0.8) * 0.4;
              b.va += (nx * 1.4 - ny * 0.8) * 0.4;
            }
          }
        }
      }

      // 3. Dibujar
      for (let i = 0; i < shapes.length; i++) {
        drawShape(shapes[i], palette[shapes[i].colorIdx]);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />;
}

export default function PageHero({ title, breadcrumb }: PageHeroProps) {
  const [portadas, setPortadas] = useState<string[]>([]);
  const [activePortada, setActivePortada] = useState(0);
  const [transitionMode, setTransitionMode] = useState<TransitionMode>('slide');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [institutionName, setInstitutionName] = useState<string>('Universidad Pública de El Alto');
  const [initials, setInitials] = useState<string>('UPEA');
  const [variant, setVariant] = useState<HeroVariant>('clear-cover');
  const [logoFailed, setLogoFailed] = useState(false);

  // Selección aleatoria entre las 2 variantes en cada visita/sección
  useEffect(() => {
    setVariant(Math.random() < 0.5 ? 'shapes' : 'clear-cover');
  }, [title, breadcrumb]);

  useEffect(() => {
    let isMounted = true;
    const cargarDatos = async () => {
      try {
        const [contentData, instData] = await Promise.all([
          api.content.getAll(),
          api.institution.getCurrentPrincipal(),
        ]);
        if (!isMounted) return;

        if (contentData.portada && contentData.portada.length > 0) {
          const lista = contentData.portada
            .map((item) => (item.portada_imagen ? utils.buildImageUrl(item.portada_imagen) : ''))
            .filter(Boolean);
          setPortadas(lista);
        }

        if (instData) {
          setLogoUrl(resolveInstitutionLogo(instData.institucion_logo));
          if (instData.institucion_nombre) {
            setInstitutionName(instData.institucion_nombre);
          }
          if (instData.institucion_iniciales) {
            setInitials(instData.institucion_iniciales.slice(0, 5).toUpperCase());
          }
        }
      } catch (error) {
        console.error('Error cargando cabecera:', error);
      }
    };

    cargarDatos();
    return () => {
      isMounted = false;
    };
  }, []);

  // Rota portadas cambiando el modo de transición dinámicamente
  useEffect(() => {
    if (portadas.length <= 1) return;
    const interval = setInterval(() => {
      setActivePortada((prev) => {
        const next = (prev + 1) % portadas.length;
        setTransitionMode(TRANSITION_MODES[next % TRANSITION_MODES.length]);
        return next;
      });
    }, 4800);
    return () => clearInterval(interval);
  }, [portadas.length]);

  const selectPortada = (idx: number) => {
    setTransitionMode(TRANSITION_MODES[idx % TRANSITION_MODES.length]);
    setActivePortada(idx);
  };

  const showLogo = Boolean(logoUrl) && !logoFailed;

  const getSlideStyle = (isActive: boolean): React.CSSProperties => {
    if (transitionMode === 'slide') {
      return {
        opacity: isActive ? 1 : 0,
        transform: isActive ? 'translateX(0%)' : 'translateX(6%)',
        transition: 'opacity 700ms ease, transform 900ms cubic-bezier(0.22, 1, 0.36, 1)',
      };
    }
    if (transitionMode === 'zoom') {
      return {
        opacity: isActive ? 1 : 0,
        transform: isActive ? 'scale(1)' : 'scale(1.12)',
        transition: 'opacity 750ms ease, transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)',
      };
    }
    if (transitionMode === 'wipe') {
      return {
        opacity: isActive ? 1 : 0,
        clipPath: isActive ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)',
        transition: 'clip-path 850ms cubic-bezier(0.77, 0, 0.175, 1), opacity 600ms ease',
      };
    }
    return {
      opacity: isActive ? 1 : 0,
      transform: isActive ? 'translateY(0%) scale(1.02)' : 'translateY(-5%) scale(1.06)',
      transition: 'opacity 750ms ease, transform 1000ms ease-out',
    };
  };

  // =========================================================================
  // VARIANTE 1: Portadas de fondo + figuras geométricas cayendo y chocando
  // =========================================================================
  if (variant === 'shapes') {
    return (
      <section
        className="relative text-white border-b-2 overflow-hidden"
        style={{
          backgroundColor: 'var(--brand-surface-dark, #161412)',
          borderColor: 'var(--brand-primary, #e68600)',
        }}
      >
        {/* Portadas dinámicas de la API de fondo */}
        <div className="absolute inset-0 pointer-events-none z-0">
          {portadas.map((portada, idx) => (
            <img
              key={`shapes-bg-${portada}-${idx}`}
              src={portada}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover"
              style={getSlideStyle(idx === activePortada)}
            />
          ))}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(105deg, rgba(16,14,12,0.82) 0%, rgba(16,14,12,0.56) 52%, rgba(16,14,12,0.34) 100%)',
            }}
          />
        </div>

        <div className="absolute inset-0 z-[1] pointer-events-none">
          <GeometricPhysicsCanvas />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 lg:py-14">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <nav aria-label="Breadcrumb" className="mb-3">
                <ol className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/35 backdrop-blur-sm border border-white/15 text-xs text-stone-200">
                  <li>
                    <Link href="/" className="hover:text-white transition-colors font-medium">
                      Inicio
                    </Link>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                    <span
                      className="font-bold"
                      style={{ color: 'var(--brand-primary-light, #f4c17a)' }}
                      aria-current="page"
                    >
                      {breadcrumb}
                    </span>
                  </li>
                </ol>
              </nav>

              <span
                className="text-[11px] sm:text-xs uppercase tracking-[0.22em] font-bold block mb-1.5"
                style={{ color: 'var(--brand-primary-light, #f4c17a)' }}
              >
                Universidad Pública de El Alto · {institutionName}
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm">
                {title}
              </h1>

              <span
                className="block h-1 w-20 rounded-full mt-4"
                style={{ backgroundColor: 'var(--brand-primary, #e68600)' }}
              />
            </div>

            {/* Logo oficial a un costado (sin círculo/borde, con luz blanca de fondo y tamaño doble) */}
            <div className="self-start sm:self-center shrink-0">
              <div className="relative w-36 h-36 sm:w-44 sm:h-44 lg:w-52 lg:h-52 flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.38) 46%, transparent 74%)',
                    filter: 'blur(18px)',
                  }}
                />
                {showLogo ? (
                  <img
                    src={logoUrl!}
                    alt={`Logo oficial de ${institutionName}`}
                    className="relative z-10 w-full h-full object-contain"
                    style={{
                      filter:
                        'drop-shadow(0 0 18px rgba(255,255,255,0.92)) drop-shadow(0 0 36px rgba(255,255,255,0.55))',
                    }}
                    onError={() => setLogoFailed(true)}
                  />
                ) : (
                  <span
                    className="relative z-10 font-extrabold text-3xl sm:text-4xl"
                    style={{
                      color: 'var(--brand-secondary, #a75c06)',
                      textShadow: '0 0 22px rgba(255,255,255,0.95)',
                    }}
                  >
                    {initials}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // VARIANTE 2: Portada clara y nítida (sin velo negro oscuro) + logo a un costado
  //             + distintos modos de transición (slide, zoom, wipe, pan)
  // =========================================================================
  return (
    <section
      className="relative border-b-2 overflow-hidden"
      style={{
        backgroundColor: 'var(--brand-surface-paper, #f6f4ef)',
        borderColor: 'var(--brand-primary, #e68600)',
      }}
    >
      {/* Portada clara y nítida con transiciones variadas */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {portadas.length > 0 ? (
          portadas.map((portada, idx) => (
            <img
              key={`clear-${portada}-${idx}`}
              src={portada}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover"
              style={getSlideStyle(idx === activePortada)}
            />
          ))
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(120deg, var(--brand-primary-soft, #fdf3e3), var(--brand-surface-band, #efe9de))',
            }}
          />
        )}

        {/* Degradado claro lateral solo para legibilidad del texto, dejando la foto nítida y luminosa */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,253,249,0.92) 0%, rgba(255,253,249,0.72) 42%, rgba(255,253,249,0.12) 78%, rgba(255,253,249,0.04) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 lg:py-14">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <nav aria-label="Breadcrumb" className="mb-3">
              <ol className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 backdrop-blur-sm border border-stone-200/90 text-xs text-stone-700 shadow-xs">
                <li>
                  <Link href="/" className="hover:text-stone-950 transition-colors font-semibold">
                    Inicio
                  </Link>
                </li>
                <li className="flex items-center gap-1.5">
                  <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                  <span
                    className="font-bold"
                    style={{ color: 'var(--brand-secondary, #a75c06)' }}
                    aria-current="page"
                  >
                    {breadcrumb}
                  </span>
                </li>
              </ol>
            </nav>

            <span
              className="text-[11px] sm:text-xs uppercase tracking-[0.22em] font-extrabold block mb-1.5"
              style={{ color: 'var(--brand-secondary, #a75c06)' }}
            >
              Universidad Pública de El Alto · {institutionName}
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-stone-900 tracking-tight leading-tight">
              {title}
            </h1>

            <div className="flex items-center gap-3 mt-4">
              <span
                className="h-1 w-16 rounded-full"
                style={{ backgroundColor: 'var(--brand-primary, #e68600)' }}
              />
              {portadas.length > 1 && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 backdrop-blur-sm border border-stone-200/80">
                  {portadas.map((_, idx) => (
                    <button
                      key={`dot-clear-${idx}`}
                      type="button"
                      onClick={() => selectPortada(idx)}
                      aria-label={`Ver portada ${idx + 1}`}
                      className="h-2 rounded-full transition-all cursor-pointer"
                      style={{
                        width: idx === activePortada ? '20px' : '8px',
                        backgroundColor:
                          idx === activePortada
                            ? 'var(--brand-primary, #e68600)'
                            : 'rgba(48,43,54,0.28)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Logo oficial a un costado (sin círculo/borde, con luz blanca de fondo y tamaño doble) */}
          <div className="self-start sm:self-center shrink-0">
            <div className="relative w-36 h-36 sm:w-44 sm:h-44 lg:w-52 lg:h-52 flex items-center justify-center">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.42) 46%, transparent 74%)',
                  filter: 'blur(18px)',
                }}
              />
              {showLogo ? (
                <img
                  src={logoUrl!}
                  alt={`Logo oficial de ${institutionName}`}
                  className="relative z-10 w-full h-full object-contain"
                  style={{
                    filter:
                      'drop-shadow(0 0 18px rgba(255,255,255,0.95)) drop-shadow(0 0 36px rgba(255,255,255,0.6))',
                  }}
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <span
                  className="relative z-10 font-extrabold text-3xl sm:text-4xl"
                  style={{
                    color: 'var(--brand-secondary, #a75c06)',
                    textShadow: '0 0 22px rgba(255,255,255,0.95)',
                  }}
                >
                  {initials}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
