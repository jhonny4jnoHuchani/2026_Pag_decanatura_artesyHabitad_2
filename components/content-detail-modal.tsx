'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ZoomIn,
  Download,
  ExternalLink,
  MessageCircle,
  Phone,
  type LucideIcon,
} from 'lucide-react';
import { sanitizeHtml } from '@/lib/sanitize';

export interface DetailMetaItem {
  label: string;
  value: string;
  icon?: LucideIcon;
  href?: string;
}

export interface DetailActionItem {
  label: string;
  href: string;
  external?: boolean;
  variant?: 'primary' | 'secondary' | 'whatsapp';
  kind?: 'document' | 'link' | 'whatsapp' | 'phone';
}

export interface ContentDetailData {
  badge: string;
  title: string;
  description?: string | null;
  image?: string | null;
  gallery?: string[];
  meta?: DetailMetaItem[];
  actions?: DetailActionItem[];
  accentColor?: string;
  secondaryColor?: string;
}

/**
 * Contenedor inteligente para imágenes y afiches de la API:
 * evita recortes de texto en flyers verticales/cuadrados usando object-contain
 * sobre un fondo ambiental suavemente difuminado.
 */
export function SmartMediaFrame({
  src,
  alt,
  className = 'aspect-[4/3]',
  fallback,
  badge,
  onClick,
  broken,
  onError,
  fit = 'contain',
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallback: ReactNode;
  badge?: ReactNode;
  onClick?: () => void;
  broken?: boolean;
  onError?: () => void;
  fit?: 'contain' | 'cover';
}) {
  const [internalBroken, setInternalBroken] = useState(false);
  const isBroken = broken || internalBroken || !src;

  useEffect(() => {
    setInternalBroken(false);
  }, [src]);

  const handleImgError = () => {
    setInternalBroken(true);
    onError?.();
  };

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      onClick={onClick}
    >
      {!isBroken && src ? (
        <>
          {fit === 'contain' && (
            <img
              src={src}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover scale-110 opacity-30 pointer-events-none"
              style={{ filter: 'blur(20px)' }}
              loading="lazy"
            />
          )}
          <div className="relative z-[1] w-full h-full flex items-center justify-center p-2 sm:p-2.5 bg-stone-100/40">
            <img
              src={src}
              alt={alt}
              loading="lazy"
              decoding="async"
              onError={handleImgError}
              className={
                fit === 'contain'
                  ? 'max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-sm transition-transform duration-500 group-hover:scale-[1.03]'
                  : 'w-full h-full object-cover transition-transform duration-500 group-hover:scale-105'
              }
            />
          </div>
        </>
      ) : (
        fallback
      )}
      {badge}
    </div>
  );
}

function RichDescription({ content }: { content?: string | null }) {
  if (!content || !content.trim()) return null;
  const hasHtml = /<\/?[a-z][\s\S]*>/i.test(content);
  if (hasHtml) {
    return (
      <div
        className="text-stone-700 text-sm sm:text-[15px] leading-relaxed space-y-2.5 content-html [&_a]:text-[#9b3d2b] [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h1]:text-lg [&_h2]:text-base [&_h3]:text-base [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_strong]:text-stone-900"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
      />
    );
  }
  return (
    <div className="text-stone-700 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line break-words">
      {content.trim()}
    </div>
  );
}

export function ContentDetailModal({
  item,
  onClose,
}: {
  item: ContentDetailData | null;
  onClose: () => void;
}) {
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!item) return;
    setActiveImage(item.image || item.gallery?.[0] || null);
    setZoomedImage(null);
    setBrokenImages({});
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (zoomedImage) {
          setZoomedImage(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [item, zoomedImage, onClose]);

  if (!mounted || !item) return null;

  const accent = item.accentColor || 'var(--brand-primary, #e68600)';
  const secondary = item.secondaryColor || 'var(--brand-secondary, #a75c06)';

  const allImages = Array.from(
    new Set(
      [item.image, ...(item.gallery || [])]
        .filter((u): u is string => Boolean(u && u.trim()))
        .filter((u) => !brokenImages[u])
    )
  );
  const currentImg =
    activeImage && !brokenImages[activeImage] ? activeImage : allImages[0] || null;
  const hasMedia = Boolean(currentImg);

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[220] flex items-end sm:items-center justify-center bg-stone-950/75 backdrop-blur-sm p-0 sm:p-4 md:p-6 overflow-y-auto"
        role="presentation"
        data-lenis-prevent
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-modal-title"
          data-lenis-prevent
          className={`relative w-full ${
            hasMedia ? 'max-w-5xl' : 'max-w-2xl'
          } max-h-[94dvh] sm:max-h-[90dvh] bg-[#fdfbf7] text-stone-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-stone-200/90 overflow-hidden flex flex-col`}
        >
          {/* Barra superior fija */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-stone-200/80 bg-[#f7f3eb] shrink-0">
            <span
              className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider text-white truncate max-w-[75%]"
              style={{
                background: `linear-gradient(135deg, ${accent}, ${secondary})`,
              }}
            >
              {item.badge}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle"
              className="w-9 h-9 rounded-full bg-white border border-stone-300 text-stone-700 hover:bg-stone-900 hover:text-white hover:border-stone-900 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cuerpo adaptable: apilado en móvil/tablet, 2 columnas en escritorio */}
          <div
            data-lenis-prevent
            className={`flex-1 min-h-0 overflow-y-auto ${
              hasMedia ? 'grid grid-cols-1 lg:grid-cols-12' : 'block'
            }`}
          >
            {/* Columna de imagen (completa sin recortar) */}
            {hasMedia && currentImg && (
              <div className="lg:col-span-6 bg-stone-900/95 relative flex flex-col justify-center border-b lg:border-b-0 lg:border-r border-stone-200/80">
                <div
                  className="relative w-full h-[38vh] min-h-[220px] sm:h-[44vh] lg:h-full lg:min-h-[420px] max-h-[540px] lg:max-h-[72dvh] flex items-center justify-center overflow-hidden p-3 sm:p-5 cursor-zoom-in group"
                  onClick={() => setZoomedImage(currentImg)}
                >
                  <img
                    src={currentImg}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-30 pointer-events-none"
                  />
                  <img
                    src={currentImg}
                    alt={item.title}
                    className="relative z-10 max-w-full max-h-full w-auto h-auto object-contain rounded-xl shadow-2xl transition-transform duration-300 group-hover:scale-[1.02]"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [currentImg]: true }))
                    }
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setZoomedImage(currentImg);
                    }}
                    className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-950/80 hover:bg-stone-950 text-white text-xs font-semibold backdrop-blur-md border border-white/15 transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Ampliar</span>
                  </button>
                </div>

                {allImages.length > 1 && (
                  <div className="flex items-center gap-2 p-3 overflow-x-auto bg-stone-950/70 border-t border-white/10">
                    {allImages.map((imgUrl, idx) => (
                      <button
                        key={imgUrl}
                        type="button"
                        onClick={() => setActiveImage(imgUrl)}
                        className={`relative w-14 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                          imgUrl === currentImg
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`Vista ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Columna de contenido e información completa */}
            <div
              data-lenis-prevent
              className={`${
                hasMedia ? 'lg:col-span-6 lg:max-h-[78dvh] lg:overflow-y-auto' : ''
              } p-5 sm:p-7 space-y-5`}
            >
              <h2
                id="detail-modal-title"
                className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-stone-900 leading-tight break-words"
              >
                {item.title}
              </h2>

              {/* Metadatos estructurados */}
              {item.meta && item.meta.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {item.meta.map((m, idx) => {
                    const Icon = m.icon;
                    const body = (
                      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-stone-200/90 shadow-xs">
                        {Icon && (
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                            style={{
                              backgroundColor: `${accent}16`,
                              color: accent,
                            }}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-500">
                            {m.label}
                          </span>
                          <span className="block text-xs sm:text-sm font-semibold text-stone-800 break-words">
                            {m.value}
                          </span>
                        </div>
                      </div>
                    );

                    return m.href ? (
                      <a
                        key={`${m.label}-${idx}`}
                        href={m.href}
                        target={m.href.startsWith('http') ? '_blank' : undefined}
                        rel={m.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                        className="block hover:opacity-90 transition-opacity"
                      >
                        {body}
                      </a>
                    ) : (
                      <div key={`${m.label}-${idx}`}>{body}</div>
                    );
                  })}
                </div>
              )}

              {/* Descripción completa */}
              {item.description && item.description.trim().length > 0 && (
                <div className="pt-4 border-t border-stone-200/80">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">
                    Detalle completo
                  </span>
                  <RichDescription content={item.description} />
                </div>
              )}

              {/* Botones de acción */}
              {item.actions && item.actions.length > 0 && (
                <div className="pt-4 border-t border-stone-200/80 flex flex-wrap gap-2.5">
                  {item.actions.map((action, idx) => {
                    const isWhatsapp = action.variant === 'whatsapp' || action.kind === 'whatsapp';
                    const isSecondary = action.variant === 'secondary';
                    const IconComponent =
                      action.kind === 'document'
                        ? Download
                        : action.kind === 'whatsapp'
                          ? MessageCircle
                          : action.kind === 'phone'
                            ? Phone
                            : ExternalLink;

                    return (
                      <a
                        key={`${action.label}-${idx}`}
                        href={action.href}
                        target={action.external ? '_blank' : undefined}
                        rel={action.external ? 'noopener noreferrer' : undefined}
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all active:scale-95 ${
                          isWhatsapp
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                            : isSecondary
                              ? 'bg-white hover:bg-stone-100 text-stone-800 border border-stone-300'
                              : 'text-white shadow-sm hover:brightness-110'
                        }`}
                        style={
                          !isWhatsapp && !isSecondary
                            ? { background: `linear-gradient(135deg, ${accent}, ${secondary})` }
                            : undefined
                        }
                      >
                        <IconComponent className="w-4 h-4 shrink-0" />
                        <span>{action.label}</span>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox a pantalla completa para leer letra pequeña de afiches */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[240] flex items-center justify-center bg-black/92 backdrop-blur-md p-3 sm:p-6"
          data-lenis-prevent
          onClick={() => setZoomedImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            aria-label="Cerrar imagen ampliada"
            className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/95 hover:bg-white text-stone-900 flex items-center justify-center shadow-xl cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={zoomedImage}
            alt={item.title}
            className="max-w-[96vw] max-h-[90dvh] w-auto h-auto object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>,
    document.body
  );
}
