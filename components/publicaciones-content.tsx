'use client';

import { useState, useEffect } from 'react';
import {
  Calendar,
  FileText,
  ExternalLink,
  TrendingUp,
  Award,
  Users,
  Briefcase,
  Download,
  ArrowUpRight,
} from 'lucide-react';
import { api, utils, Publicacion } from '@/lib/api';
import { cleanPlainText, isValidDocumentUrl } from '@/lib/utils';
import {
  ContentDetailModal,
  SmartMediaFrame,
  type ContentDetailData,
  type DetailActionItem,
  type DetailMetaItem,
} from '@/components/content-detail-modal';

interface PublicacionesContentProps {
  colors: {
    primario: string;
    secundario: string;
    terciario: string;
  };
}

export default function PublicacionesContent({ colors }: PublicacionesContentProps) {
  const [publicaciones, setPublicaciones] = useState<Publicacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState<ContentDetailData | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});
  const [counts, setCounts] = useState({
    convocatorias: 0,
    comunicados: 0,
    avisos: 0,
    seminarios: 0,
    cursos: 0,
    servicios: 0,
    ofertas: 0,
    publicaciones: 0,
    gacetas: 0,
    eventos: 0,
    videos: 0,
    enlaces: 0,
  });

  useEffect(() => {
    const cargarTodo = async () => {
      try {
        const [eventsData, resourcesData, contentData] = await Promise.all([
          api.events.getAll(),
          api.resources.getAll(),
          api.content.getAll(),
        ]);

        setPublicaciones(resourcesData.upea_publicaciones || []);

        setCounts({
          convocatorias: (eventsData.convocatorias || []).filter((c) =>
            c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase().includes('convocatoria')
          ).length,
          comunicados: (eventsData.convocatorias || []).filter((c) =>
            c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase().includes('comunicado')
          ).length,
          avisos: (eventsData.convocatorias || []).filter((c) =>
            c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase().includes('aviso')
          ).length,
          seminarios: (eventsData.cursos || []).filter((c) =>
            c.tipo_curso_otro?.tipo_conv_curso_nombre?.toLowerCase().includes('seminario')
          ).length,
          cursos: (eventsData.cursos || []).filter(
            (c) => !c.tipo_curso_otro?.tipo_conv_curso_nombre?.toLowerCase().includes('seminario')
          ).length,
          servicios: (eventsData.serviciosCarrera || []).length,
          ofertas: (eventsData.ofertasAcademicas || []).length,
          publicaciones: (resourcesData.upea_publicaciones || []).length,
          gacetas: (eventsData.upea_gaceta_universitaria || []).length,
          eventos: (eventsData.upea_evento || []).length,
          videos: (contentData.upea_videos || []).length,
          enlaces: (resourcesData.linksExternoInterno || []).filter((l) => l.estado === 1).length,
        });
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };

    cargarTodo();
  }, []);

  const formatDate = (d?: string | null) => {
    if (!d) return 'Por definir';
    const parsed = new Date(d);
    if (Number.isNaN(parsed.getTime())) return d;
    return parsed.toLocaleDateString('es-BO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const openDetail = (pub: Publicacion) => {
    const meta: DetailMetaItem[] = [];
    if (pub.publicaciones_fecha) {
      meta.push({ label: 'Fecha', value: formatDate(pub.publicaciones_fecha), icon: Calendar });
    }
    if (pub.publicaciones_autor) {
      meta.push({ label: 'Autor', value: pub.publicaciones_autor, icon: Users });
    }
    if (pub.publicaciones_tipo) {
      meta.push({ label: 'Tipo', value: pub.publicaciones_tipo, icon: FileText });
    }

    const actions: DetailActionItem[] = [];
    if (isValidDocumentUrl(pub.publicaciones_documento)) {
      actions.push({
        label: 'Ver / Descargar documento',
        href: `/documento?url=${encodeURIComponent(utils.buildImageUrl(pub.publicaciones_documento))}`,
        kind: 'document',
        variant: 'primary',
      });
    }

    setSelectedDetail({
      badge: pub.publicaciones_tipo || 'Publicación',
      title: pub.publicaciones_titulo,
      description: pub.publicaciones_descripcion,
      image:
        pub.publicaciones_imagen && !brokenImages[pub.publicaciones_id]
          ? utils.buildImageUrl(pub.publicaciones_imagen)
          : null,
      meta,
      actions,
      accentColor: colors.primario,
      secondaryColor: colors.terciario,
    });
  };

  const categoriesData = [
    { name: 'Convocatorias', count: counts.convocatorias, href: '/convocatorias', icon: FileText },
    { name: 'Comunicados', count: counts.comunicados, href: '/comunicados', icon: FileText },
    { name: 'Avisos', count: counts.avisos, href: '/avisos', icon: FileText },
    { name: 'Seminarios', count: counts.seminarios, href: '/seminarios', icon: TrendingUp },
    { name: 'Cursos', count: counts.cursos, href: '/cursos', icon: Award },
    { name: 'Servicios', count: counts.servicios, href: '/servicios', icon: Briefcase },
    { name: 'Ofertas Académicas', count: counts.ofertas, href: '/ofertas', icon: Award },
    { name: 'Publicaciones', count: counts.publicaciones, href: '/publicaciones', icon: FileText },
    { name: 'Gaceta', count: counts.gacetas, href: '/gacetas', icon: FileText },
    { name: 'Eventos', count: counts.eventos, href: '/eventos', icon: Calendar },
    { name: 'Videos', count: counts.videos, href: '/videos', icon: TrendingUp },
    { name: 'Enlaces', count: counts.enlaces, href: '/enlaces', icon: ExternalLink },
  ].filter((cat) => cat.count > 0);

  if (loading) {
    return (
      <section className="py-16 sm:py-24 px-4 bg-white min-h-[60vh] flex items-center justify-center relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-4 px-5 sm:px-7 py-4 sm:py-5 rounded-3xl border border-white/80 bg-white/75 backdrop-blur-xl shadow-2xl shadow-slate-300/40">
          <div
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border shrink-0"
            style={{
              color: colors.primario,
              borderColor: `${colors.primario}55`,
              backgroundColor: `${colors.primario}12`,
            }}
          >
            <FileText className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse" />
          </div>
          <div>
            <p className="text-slate-900 text-base sm:text-lg font-black">Cargando publicaciones</p>
            <p className="text-slate-500 text-xs sm:text-sm">Preparando artículos y documentos...</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 sm:py-16 lg:py-24 px-4 sm:px-6 relative overflow-hidden bg-white">
      <ContentDetailModal item={selectedDetail} onClose={() => setSelectedDetail(null)} />

      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(135deg, ${colors.primario}24 0%, rgba(255,255,255,0.78) 36%, ${colors.terciario}24 100%)`,
          }}
        />
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute left-1/2 top-[-10rem] h-[150%] w-[54rem] origin-top -translate-x-[92%] -rotate-[31deg] rounded-full blur-[78px] opacity-90"
            style={{
              background: `linear-gradient(180deg, ${colors.primario}bb 0%, ${colors.secundario}75 42%, transparent 80%)`,
            }}
          />
          <div
            className="absolute left-1/2 top-[-10rem] h-[150%] w-[54rem] origin-top -translate-x-[8%] rotate-[31deg] rounded-full blur-[78px] opacity-90"
            style={{
              background: `linear-gradient(180deg, ${colors.terciario}bb 0%, ${colors.primario}75 42%, transparent 80%)`,
            }}
          />
        </div>
        <div className="absolute inset-0 bg-white/38" />
        <div className="absolute inset-0 opacity-[0.045] bg-[linear-gradient(rgba(15,23,42,0.45)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.45)_1px,transparent_1px)] bg-[size:72px_72px]" />
        <div className="hidden sm:block absolute left-8 top-8 w-12 h-12 border-l-2 border-t-2 border-slate-400/45" />
        <div className="hidden sm:block absolute right-8 top-8 w-12 h-12 border-r-2 border-t-2 border-slate-400/45" />
        <div className="hidden sm:block absolute left-8 bottom-8 w-12 h-12 border-l-2 border-b-2 border-slate-400/45" />
        <div className="hidden sm:block absolute right-8 bottom-8 w-12 h-12 border-r-2 border-b-2 border-slate-400/45" />
      </div>

      <div className="container mx-auto max-w-7xl relative z-10">
        <div className="text-center mb-10 sm:mb-14">
          <div
            className="inline-flex items-center gap-3 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border backdrop-blur-xl mb-5"
            style={{
              borderColor: `${colors.primario}35`,
              backgroundColor: `${colors.primario}10`,
              boxShadow: `0 18px 45px ${colors.primario}18`,
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse shrink-0"
              style={{
                backgroundColor: colors.primario,
                boxShadow: `0 0 16px ${colors.primario}`,
              }}
            />
            <span className="text-[11px] sm:text-sm font-black tracking-[0.22em] sm:tracking-[0.28em] uppercase text-slate-700">
              Producción académica
            </span>
          </div>

          <div className="flex items-center justify-center gap-3 sm:gap-4 mt-4 sm:mt-6">
            <div
              className="h-px w-12 sm:w-32"
              style={{ background: `linear-gradient(90deg, transparent, ${colors.primario})` }}
            />
            <span
              className="px-4 py-1.5 rounded-full text-xs font-black tracking-[0.22em] uppercase border bg-white/70 backdrop-blur-xl"
              style={{ color: colors.primario, borderColor: `${colors.primario}35` }}
            >
              Documentos
            </span>
            <div
              className="h-px w-12 sm:w-32"
              style={{ background: `linear-gradient(90deg, ${colors.terciario}, transparent)` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-10">
          <div className="lg:col-span-3 space-y-6 sm:space-y-8">
            {publicaciones.length === 0 ? (
              <div className="relative overflow-hidden rounded-[2rem] border bg-white/78 backdrop-blur-xl p-10 sm:p-16 text-center shadow-2xl shadow-slate-300/30">
                <FileText
                  className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 opacity-70"
                  style={{ color: colors.primario }}
                />
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">
                  No hay publicaciones disponibles
                </h3>
                <p className="text-slate-500 text-sm sm:text-base">
                  Pronto compartiremos nuevos artículos.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-7">
                {publicaciones.map((pub, index) => (
                  <article
                    key={pub.publicaciones_id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openDetail(pub)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openDetail(pub);
                      }
                    }}
                    className="group relative overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] border bg-white/82 backdrop-blur-xl p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col text-left"
                    style={{
                      borderColor: `${colors.primario}28`,
                      boxShadow: `0 24px 70px rgba(15,23,42,0.10), 0 18px 45px ${colors.primario}12, inset 0 1px 0 rgba(255,255,255,0.90)`,
                    }}
                  >
                    <span
                      className="hidden sm:block absolute top-4 right-5 text-4xl font-black leading-none opacity-10 pointer-events-none"
                      style={{ color: colors.primario }}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <div className="relative z-10 flex flex-col gap-4 sm:gap-5 flex-1">
                      <SmartMediaFrame
                        src={
                          pub.publicaciones_imagen
                            ? utils.buildImageUrl(pub.publicaciones_imagen)
                            : null
                        }
                        alt={pub.publicaciones_titulo}
                        broken={brokenImages[pub.publicaciones_id]}
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [pub.publicaciones_id]: true }))
                        }
                        className="w-full aspect-[4/3] rounded-[1.25rem] sm:rounded-[1.5rem] border bg-stone-100/80 shadow-lg"
                        fallback={
                          <div
                            className="w-full h-full flex items-center justify-center"
                            style={{
                              background: `linear-gradient(135deg, ${colors.primario}18, ${colors.terciario}14)`,
                            }}
                          >
                            <FileText
                              className="w-14 h-14 opacity-60"
                              style={{ color: colors.primario }}
                            />
                          </div>
                        }
                      />

                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <span
                            className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-black text-white mb-2.5 shadow-md"
                            style={{
                              background: `linear-gradient(135deg, ${colors.primario}, ${colors.terciario})`,
                            }}
                          >
                            {pub.publicaciones_tipo || 'Publicación'}
                          </span>

                          <h3 className="text-lg sm:text-xl font-black text-slate-900 mb-2.5 leading-tight break-words">
                            {pub.publicaciones_titulo}
                          </h3>

                          <p className="text-slate-600 text-sm mb-4 line-clamp-3 leading-relaxed">
                            {cleanPlainText(pub.publicaciones_descripcion)}
                          </p>
                        </div>

                        <div className="space-y-3">
                          <div className="flex flex-col gap-2 text-xs sm:text-sm text-slate-600">
                            {pub.publicaciones_fecha && (
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-8 h-8 rounded-xl flex items-center justify-center bg-white border shrink-0"
                                  style={{
                                    color: colors.secundario,
                                    borderColor: `${colors.secundario}30`,
                                  }}
                                >
                                  <Calendar className="w-4 h-4" />
                                </span>
                                <span>
                                  <b className="text-slate-800">Fecha:</b>{' '}
                                  {formatDate(pub.publicaciones_fecha)}
                                </span>
                              </div>
                            )}

                            {pub.publicaciones_autor && (
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-8 h-8 rounded-xl flex items-center justify-center bg-white border shrink-0"
                                  style={{
                                    color: colors.terciario,
                                    borderColor: `${colors.terciario}30`,
                                  }}
                                >
                                  <Users className="w-4 h-4" />
                                </span>
                                <span className="truncate">
                                  <b className="text-slate-800">Autor:</b> {pub.publicaciones_autor}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                            <span
                              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-transform group-hover:translate-x-1"
                              style={{ color: colors.primario }}
                            >
                              Ver detalle completo
                              <ArrowUpRight className="w-4 h-4" />
                            </span>

                            {isValidDocumentUrl(pub.publicaciones_documento) && (
                              <a
                                href={`/documento?url=${encodeURIComponent(utils.buildImageUrl(pub.publicaciones_documento))}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black text-white transition-all hover:scale-105"
                                style={{
                                  background: `linear-gradient(135deg, ${colors.primario}, ${colors.terciario})`,
                                }}
                              >
                                <Download className="w-3.5 h-3.5" />
                                Documento
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-24 space-y-6">
              <div className="text-center pb-4 border-b border-slate-300/70">
                <h3 className="text-lg sm:text-xl font-black text-slate-800 tracking-[0.18em]">
                  CATEGORÍAS
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {categoriesData.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <a
                      key={cat.name}
                      href={cat.href}
                      className="group flex items-center justify-between p-3.5 sm:p-4 rounded-2xl border bg-white/75 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5"
                      style={{
                        borderColor: `${colors.primario}24`,
                        boxShadow: `0 14px 35px rgba(15,23,42,0.08)`,
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border bg-white group-hover:scale-105 transition-transform shrink-0"
                          style={{
                            color: colors.primario,
                            borderColor: `${colors.primario}30`,
                          }}
                        >
                          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                        </span>
                        <span className="text-sm font-bold text-slate-700 group-hover:text-slate-950 truncate">
                          {cat.name}
                        </span>
                      </div>

                      <span
                        className="px-2.5 py-0.5 rounded-full text-xs font-black text-white shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${colors.primario}, ${colors.terciario})`,
                        }}
                      >
                        {cat.count}
                      </span>
                    </a>
                  );
                })}
              </div>

              <div
                className="p-6 rounded-[1.5rem] border bg-white/75 backdrop-blur-xl text-center"
                style={{
                  borderColor: `${colors.primario}30`,
                  boxShadow: `0 20px 50px ${colors.primario}12`,
                }}
              >
                <FileText className="w-10 h-10 mx-auto mb-3" style={{ color: colors.primario }} />
                <p className="text-sm text-slate-500 mb-3">
                  Consulta publicaciones, artículos y documentos disponibles.
                </p>
                <a
                  href="/contacto"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl font-black text-sm transition-all hover:scale-105 text-white"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primario}, ${colors.terciario})`,
                    boxShadow: `0 14px 28px ${colors.primario}25`,
                  }}
                >
                  Más información
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
