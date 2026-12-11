'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Sparkles } from 'lucide-react';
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

type HeroVariant = 'editorial' | 'showcase';

export default function PageHero({ title, breadcrumb }: PageHeroProps) {
  const [portadas, setPortadas] = useState<string[]>([]);
  const [activePortada, setActivePortada] = useState(0);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [institutionName, setInstitutionName] = useState<string>('Universidad Pública de El Alto');
  const [initials, setInitials] = useState<string>('UPEA');
  const [variant, setVariant] = useState<HeroVariant>('editorial');
  const [logoFailed, setLogoFailed] = useState(false);

  // Selección aleatoria entre las 2 variantes visuales al entrar a cada página interna
  useEffect(() => {
    setVariant(Math.random() < 0.5 ? 'editorial' : 'showcase');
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

  useEffect(() => {
    if (portadas.length <= 1) return;
    const interval = setInterval(() => {
      setActivePortada((prev) => (prev + 1) % portadas.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [portadas.length]);

  const currentPortada = portadas[activePortada] || null;
  const showLogo = Boolean(logoUrl) && !logoFailed;

  // =========================================================================
  // VARIANTE B: Showcase con ventana panorámica de portada dinámica + sello
  // =========================================================================
  if (variant === 'showcase') {
    return (
      <section
        className="relative text-white border-b-2 overflow-hidden"
        style={{
          backgroundColor: 'var(--brand-surface-dark, #171816)',
          borderColor: 'var(--brand-primary, #e68600)',
        }}
      >
        {/* Fondo sutil con portadas difuminadas y haz de color institucional */}
        <div className="absolute inset-0 pointer-events-none z-0">
          {portadas.map((portada, idx) => (
            <img
              key={`${portada}-${idx}`}
              src={portada}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full object-cover scale-105 transition-opacity duration-1000 ${
                idx === activePortada ? 'opacity-20' : 'opacity-0'
              }`}
              style={{ filter: 'blur(6px)' }}
            />
          ))}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(120deg, var(--brand-surface-dark, #141210) 15%, color-mix(in srgb, var(--brand-secondary, #a75c06) 36%, #141210) 65%, var(--brand-surface-dark, #141210) 100%)',
              opacity: 0.9,
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Bloque izquierdo: sello institucional + título */}
            <div className="md:col-span-7 flex flex-col gap-3">
              <nav aria-label="Breadcrumb">
                <ol className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs text-stone-200">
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

              <div className="flex items-center gap-4 mt-1">
                <div
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/95 p-2 flex items-center justify-center shrink-0 shadow-xl border-2"
                  style={{ borderColor: 'var(--brand-primary, #e68600)' }}
                >
                  {showLogo ? (
                    <img
                      src={logoUrl!}
                      alt={`Logo de ${institutionName}`}
                      className="w-full h-full object-contain"
                      onError={() => setLogoFailed(true)}
                    />
                  ) : (
                    <span
                      className="font-extrabold text-lg"
                      style={{ color: 'var(--brand-secondary, #a75c06)' }}
                    >
                      {initials}
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] font-bold mb-1"
                    style={{ color: 'var(--brand-primary-light, #f4c17a)' }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {institutionName} · UPEA
                  </span>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.05] break-words">
                    {title}
                  </h1>
                </div>
              </div>
            </div>

            {/* Bloque derecho: ventana panorámica de portada dinámica */}
            <div className="md:col-span-5">
              <div
                className="relative h-36 sm:h-40 rounded-2xl overflow-hidden border shadow-2xl bg-black/40"
                style={{ borderColor: 'color-mix(in srgb, var(--brand-primary, #e68600) 50%, transparent)' }}
              >
                {currentPortada ? (
                  portadas.map((portada, idx) => (
                    <img
                      key={`card-${portada}-${idx}`}
                      src={portada}
                      alt={`Portada ${idx + 1}`}
                      className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ${
                        idx === activePortada ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                      }`}
                    />
                  ))
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-xs uppercase tracking-widest text-white/70"
                    style={{
                      background:
                        'linear-gradient(135deg, var(--brand-primary, #e68600), var(--brand-secondary, #a75c06))',
                    }}
                  >
                    {institutionName}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                {portadas.length > 1 && (
                  <div className="absolute bottom-2.5 right-3 z-10 flex items-center gap-1.5">
                    {portadas.map((_, idx) => (
                      <button
                        key={`dot-b-${idx}`}
                        type="button"
                        onClick={() => setActivePortada(idx)}
                        aria-label={`Ver portada ${idx + 1}`}
                        className="h-1.5 rounded-full transition-all cursor-pointer"
                        style={{
                          width: idx === activePortada ? '22px' : '7px',
                          backgroundColor:
                            idx === activePortada
                              ? 'var(--brand-primary, #e68600)'
                              : 'rgba(255,255,255,0.55)',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // VARIANTE A: Editorial con medallón circular de logo y transición de portadas
  // =========================================================================
  return (
    <section
      className="relative text-white border-b-2 overflow-hidden"
      style={{
        backgroundColor: 'var(--brand-surface-dark, #171816)',
        borderColor: 'var(--brand-primary, #e68600)',
      }}
    >
      {/* Portadas dinámicas con crossfade */}
      {portadas.length > 0 && (
        <div className="absolute inset-0 pointer-events-none z-0">
          {portadas.map((portada, idx) => (
            <img
              key={`${portada}-${idx}`}
              src={portada}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ${
                idx === activePortada ? 'opacity-35 scale-100' : 'opacity-0 scale-105'
              }`}
            />
          ))}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(95deg, var(--brand-surface-dark, #141210) 0%, color-mix(in srgb, var(--brand-surface-dark, #141210) 84%, transparent) 58%, color-mix(in srgb, var(--brand-secondary, #a75c06) 45%, #141210) 100%)',
            }}
          />
        </div>
      )}

      {/* Línea vertical decorativa de acento */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1.5 z-10"
        style={{
          background:
            'linear-gradient(180deg, var(--brand-primary, #e68600), var(--brand-secondary, #a75c06))',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 lg:py-14">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <nav aria-label="Breadcrumb" className="mb-3">
              <ol className="inline-flex items-center gap-2 text-xs sm:text-sm text-stone-300">
                <li>
                  <Link href="/" className="hover:text-white transition-colors font-medium">
                    Inicio
                  </Link>
                </li>
                <li className="flex items-center gap-2">
                  <ChevronRight className="w-3.5 h-3.5 opacity-65" />
                  <span
                    className="font-semibold"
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

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
              {title}
            </h1>

            <div className="flex items-center gap-3 mt-4">
              <span
                className="h-1 w-16 rounded-full"
                style={{ backgroundColor: 'var(--brand-primary, #e68600)' }}
              />
              {portadas.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {portadas.map((_, idx) => (
                    <button
                      key={`dot-a-${idx}`}
                      type="button"
                      onClick={() => setActivePortada(idx)}
                      aria-label={`Ver portada ${idx + 1}`}
                      className="h-1.5 rounded-full transition-all cursor-pointer"
                      style={{
                        width: idx === activePortada ? '20px' : '6px',
                        backgroundColor:
                          idx === activePortada
                            ? 'var(--brand-primary, #e68600)'
                            : 'rgba(255,255,255,0.4)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Medallón circular con el logo oficial */}
          <div className="flex items-center gap-4 self-start sm:self-center shrink-0">
            <div
              className="relative w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 rounded-full bg-white/95 p-2.5 flex items-center justify-center shadow-2xl border-2"
              style={{
                borderColor: 'var(--brand-primary, #e68600)',
                boxShadow:
                  '0 14px 36px rgba(0,0,0,0.45), 0 0 0 6px color-mix(in srgb, var(--brand-primary, #e68600) 24%, transparent)',
              }}
            >
              {showLogo ? (
                <img
                  src={logoUrl!}
                  alt={`Logo oficial de ${institutionName}`}
                  className="w-full h-full object-contain"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <span
                  className="font-extrabold text-xl"
                  style={{ color: 'var(--brand-secondary, #a75c06)' }}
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
