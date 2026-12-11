'use client';

import { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  TrendingUp,
  Award,
  FileText,
  ExternalLink,
  Briefcase,
  Users,
  ArrowUpRight,
  GraduationCap,
  Banknote,
} from 'lucide-react';
import { api, utils, Curso } from '@/lib/api';
import { cleanPlainText } from '@/lib/utils';
import {
  ContentDetailModal,
  SmartMediaFrame,
  type ContentDetailData,
  type DetailActionItem,
  type DetailMetaItem,
} from '@/components/content-detail-modal';

interface SeminariosContentProps {
  colors: { primario: string; secundario: string; terciario: string };
}

function buildSeminarioCostLabel(seminario: Curso): string | null {
  const parts: string[] = [];
  if (seminario.det_costo > 0) parts.push(`Est. Bs ${seminario.det_costo}`);
  if (seminario.det_costo_ext > 0 && seminario.det_costo_ext !== seminario.det_costo) {
    parts.push(`Ext. Bs ${seminario.det_costo_ext}`);
  }
  if (
    seminario.det_costo_profe > 0 &&
    seminario.det_costo_profe !== seminario.det_costo &&
    seminario.det_costo_profe !== seminario.det_costo_ext
  ) {
    parts.push(`Prof. Bs ${seminario.det_costo_profe}`);
  }
  if (parts.length === 0) return null;
  if (
    seminario.det_costo > 0 &&
    seminario.det_costo === seminario.det_costo_ext &&
    seminario.det_costo === seminario.det_costo_profe
  ) {
    return `Bs ${seminario.det_costo}`;
  }
  return parts.join(' · ');
}

export default function SeminariosContent({ colors }: SeminariosContentProps) {
  const [seminarios, setSeminarios] = useState<Curso[]>([]);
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

        const todosCursos = eventsData.cursos || [];
        const soloSeminarios = todosCursos.filter((c: Curso) => {
          const tipo = c.tipo_curso_otro?.tipo_conv_curso_nombre?.toLowerCase() || '';
          return tipo.includes('seminario');
        });

        setSeminarios(soloSeminarios);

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
          seminarios: soloSeminarios.length,
          cursos: todosCursos.filter(
            (c: Curso) => !c.tipo_curso_otro?.tipo_conv_curso_nombre?.toLowerCase().includes('seminario')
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

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Por definir';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('es-BO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const openDetail = (seminario: Curso) => {
    const meta: DetailMetaItem[] = [];
    if (seminario.det_fecha_ini) {
      meta.push({ label: 'Fecha de inicio', value: formatDate(seminario.det_fecha_ini), icon: Calendar });
    }
    if (seminario.det_fecha_fin && seminario.det_fecha_fin !== seminario.det_fecha_ini) {
      meta.push({ label: 'Fecha de cierre', value: formatDate(seminario.det_fecha_fin), icon: Calendar });
    }
    if (seminario.det_hora_ini) {
      meta.push({ label: 'Hora de inicio', value: seminario.det_hora_ini.slice(0, 5), icon: Clock });
    }
    if (seminario.det_modalidad) {
      meta.push({ label: 'Modalidad', value: seminario.det_modalidad, icon: GraduationCap });
    }
    if (seminario.det_lugar_curso) {
      meta.push({ label: 'Lugar', value: seminario.det_lugar_curso, icon: MapPin });
    }
    if (seminario.det_carga_horaria) {
      meta.push({
        label: 'Carga horaria',
        value: `${seminario.det_carga_horaria} ${seminario.det_carga_horaria === 1 ? 'hora' : 'horas'}`,
        icon: Clock,
      });
    }
    if (seminario.det_cupo_max) {
      meta.push({
        label: 'Cupo máximo',
        value: `${seminario.det_cupo_max} participantes`,
        icon: Users,
      });
    }
    const costLabel = buildSeminarioCostLabel(seminario);
    if (costLabel) {
      meta.push({ label: 'Inversión', value: costLabel, icon: Banknote });
    }

    const actions: DetailActionItem[] = [];
    if (seminario.det_grupo_whatssap && /^https?:\/\//i.test(seminario.det_grupo_whatssap.trim())) {
      actions.push({
        label: 'Unirse al grupo de WhatsApp',
        href: seminario.det_grupo_whatssap.trim(),
        external: true,
        kind: 'whatsapp',
        variant: 'whatsapp',
      });
    }

    setSelectedDetail({
      badge: seminario.tipo_curso_otro?.tipo_conv_curso_nombre || 'Seminario',
      title: seminario.det_titulo,
      description: seminario.det_descripcion,
      image:
        seminario.det_img_portada && !brokenImages[seminario.iddetalle_cursos_academicos]
          ? utils.buildImageUrl(seminario.det_img_portada)
          : null,
      meta,
      actions,
      accentColor: colors.terciario,
      secondaryColor: colors.primario,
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
              color: colors.terciario,
              borderColor: `${colors.terciario}55`,
              backgroundColor: `${colors.terciario}12`,
            }}
          >
            <TrendingUp className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse" />
          </div>
          <div>
            <p className="text-slate-900 text-base sm:text-lg font-black">Cargando seminarios</p>
            <p className="text-slate-500 text-xs sm:text-sm">Preparando contenido académico...</p>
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
              borderColor: `${colors.terciario}35`,
              backgroundColor: `${colors.terciario}10`,
              boxShadow: `0 18px 45px ${colors.terciario}18`,
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse shrink-0"
              style={{
                backgroundColor: colors.terciario,
                boxShadow: `0 0 16px ${colors.terciario}`,
              }}
            />
            <span className="text-[11px] sm:text-sm font-black tracking-[0.22em] sm:tracking-[0.28em] uppercase text-slate-700">
              Formación académica
            </span>
          </div>

          <div className="flex items-center justify-center gap-3 sm:gap-4 mt-4 sm:mt-6">
            <div
              className="h-px w-12 sm:w-32"
              style={{ background: `linear-gradient(90deg, transparent, ${colors.primario})` }}
            />
            <span
              className="px-4 py-1.5 rounded-full text-xs font-black tracking-[0.22em] uppercase border bg-white/70 backdrop-blur-xl"
              style={{ color: colors.terciario, borderColor: `${colors.terciario}35` }}
            >
              Académico
            </span>
            <div
              className="h-px w-12 sm:w-32"
              style={{ background: `linear-gradient(90deg, ${colors.terciario}, transparent)` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-10">
          <div className="lg:col-span-3 space-y-6 sm:space-y-8">
            {seminarios.length === 0 ? (
              <div className="relative overflow-hidden rounded-[2rem] border bg-white/78 backdrop-blur-xl p-10 sm:p-16 text-center shadow-2xl shadow-slate-300/30">
                <TrendingUp
                  className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 opacity-70"
                  style={{ color: colors.terciario }}
                />
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">
                  No hay seminarios disponibles
                </h3>
                <p className="text-slate-500 text-sm sm:text-base">
                  Pronto publicaremos nuevos seminarios.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-7">
                {seminarios.map((seminario, index) => (
                  <article
                    key={seminario.iddetalle_cursos_academicos}
                    role="button"
                    tabIndex={0}
                    onClick={() => openDetail(seminario)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openDetail(seminario);
                      }
                    }}
                    className="group relative overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] border bg-white/82 backdrop-blur-xl p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col text-left"
                    style={{
                      borderColor: `${colors.terciario}32`,
                      boxShadow: `0 24px 70px rgba(15,23,42,0.10), 0 18px 45px ${colors.terciario}12, inset 0 1px 0 rgba(255,255,255,0.90)`,
                    }}
                  >
                    <span
                      className="hidden sm:block absolute top-4 right-5 text-4xl font-black leading-none opacity-10 pointer-events-none"
                      style={{ color: colors.terciario }}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <div className="relative z-10 flex flex-col gap-4 sm:gap-5 flex-1">
                      <SmartMediaFrame
                        src={
                          seminario.det_img_portada
                            ? utils.buildImageUrl(seminario.det_img_portada)
                            : null
                        }
                        alt={seminario.det_titulo}
                        broken={brokenImages[seminario.iddetalle_cursos_academicos]}
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [seminario.iddetalle_cursos_academicos]: true,
                          }))
                        }
                        className="w-full aspect-[4/3] rounded-[1.25rem] sm:rounded-[1.5rem] border bg-stone-100/80 shadow-lg"
                        fallback={
                          <div
                            className="w-full h-full flex items-center justify-center"
                            style={{
                              background: `linear-gradient(135deg, ${colors.terciario}18, ${colors.primario}14)`,
                            }}
                          >
                            <TrendingUp
                              className="w-14 h-14 opacity-60"
                              style={{ color: colors.terciario }}
                            />
                          </div>
                        }
                      />

                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-2.5">
                            <span
                              className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black text-white shadow-md"
                              style={{
                                background: `linear-gradient(135deg, ${colors.terciario}, ${colors.primario})`,
                              }}
                            >
                              {seminario.tipo_curso_otro?.tipo_conv_curso_nombre || 'Seminario'}
                            </span>
                            {seminario.det_modalidad && (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-stone-100 text-stone-700 border border-stone-200">
                                {seminario.det_modalidad}
                              </span>
                            )}
                          </div>

                          <h3 className="text-lg sm:text-xl font-black text-slate-900 line-clamp-2 mb-2.5 leading-tight break-words">
                            {seminario.det_titulo}
                          </h3>

                          <p className="text-slate-600 text-sm line-clamp-3 leading-relaxed mb-4">
                            {cleanPlainText(seminario.det_descripcion)}
                          </p>
                        </div>

                        <div className="space-y-3">
                          <div className="space-y-2 pt-3 border-t border-slate-200/80 text-xs sm:text-sm text-slate-600">
                            {seminario.det_fecha_ini && (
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
                                  <b className="text-slate-800">Inicio:</b>{' '}
                                  {formatDate(seminario.det_fecha_ini)}
                                </span>
                              </div>
                            )}

                            {seminario.det_lugar_curso && (
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-8 h-8 rounded-xl flex items-center justify-center bg-white border shrink-0"
                                  style={{
                                    color: colors.terciario,
                                    borderColor: `${colors.terciario}30`,
                                  }}
                                >
                                  <MapPin className="w-4 h-4" />
                                </span>
                                <span className="truncate">{seminario.det_lugar_curso}</span>
                              </div>
                            )}

                            {seminario.det_carga_horaria > 0 && (
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-8 h-8 rounded-xl flex items-center justify-center bg-white border shrink-0"
                                  style={{
                                    color: colors.primario,
                                    borderColor: `${colors.primario}30`,
                                  }}
                                >
                                  <Clock className="w-4 h-4" />
                                </span>
                                <span>
                                  <b className="text-slate-800">{seminario.det_carga_horaria}</b>{' '}
                                  {seminario.det_carga_horaria === 1 ? 'hora' : 'horas'}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-200/70">
                            <span
                              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-transform group-hover:translate-x-1"
                              style={{ color: colors.terciario }}
                            >
                              Ver costos y detalle
                              <ArrowUpRight className="w-4 h-4" />
                            </span>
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
                  borderColor: `${colors.terciario}30`,
                  boxShadow: `0 20px 50px ${colors.terciario}12`,
                }}
              >
                <TrendingUp className="w-10 h-10 mx-auto mb-3" style={{ color: colors.terciario }} />
                <p className="text-sm text-slate-500 mb-3">
                  Revisa las actividades académicas disponibles y participa en nuevos seminarios.
                </p>
                <a
                  href="/contacto"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl font-black text-sm transition-all hover:scale-105 text-white"
                  style={{
                    background: `linear-gradient(135deg, ${colors.terciario}, ${colors.primario})`,
                    boxShadow: `0 14px 28px ${colors.terciario}25`,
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
