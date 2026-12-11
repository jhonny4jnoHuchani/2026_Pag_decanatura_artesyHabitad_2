'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Briefcase,
  Target,
  Eye,
  Users,
  Building2,
  FileText,
  Video,
  Award,
  Calendar,
  Link as LinkIcon,
  ChevronRight,
  User,
  Loader2,
  Network,
  Download,
  History,
  ExternalLink,
} from 'lucide-react';
import { api, utils, type Autoridad, type DescripcionInstitucion } from '@/lib/api';
import { sanitizeHtml } from '@/lib/sanitize';
import { isValidDocumentUrl } from '@/lib/utils';

interface NosotrosContentProps {
  colors?: { primario: string; secundario: string; terciario: string };
}

function RichOrPlainText({ content, className }: { content?: string | null; className?: string }) {
  if (!content || !content.trim()) return null;
  const hasHtmlTags = /<\/?[a-z][\s\S]*>/i.test(content);
  if (hasHtmlTags) {
    return (
      <div
        className={`${className || ''} content-html`}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
      />
    );
  }
  return <div className={`${className || ''} whitespace-pre-line`}>{content.trim()}</div>;
}

export default function NosotrosContent({}: NosotrosContentProps) {
  const [institucion, setInstitucion] = useState<DescripcionInstitucion | null>(null);
  const [autoridades, setAutoridades] = useState<Autoridad[]>([]);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);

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
    let isMounted = true;
    const cargarTodo = async () => {
      try {
        const [instData, contentData, eventsData, resourcesData] = await Promise.all([
          api.institution.getCurrentPrincipal(),
          api.content.getAll(),
          api.events.getAll(),
          api.resources.getAll(),
        ]);

        if (isMounted) {
          setInstitucion(instData);
          setAutoridades(contentData.autoridad || []);

          const todasConv = eventsData.convocatorias || [];
          const todosCursos = eventsData.cursos || [];

          setCounts({
            convocatorias: todasConv.filter((c) => {
              const tipo = c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase() || '';
              const titulo = c.con_titulo?.toLowerCase() || '';
              return tipo.includes('convocatoria') || titulo.includes('convocatoria');
            }).length,
            comunicados: todasConv.filter((c) => {
              const tipo = c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase() || '';
              const titulo = c.con_titulo?.toLowerCase() || '';
              return tipo.includes('comunicado') || titulo.includes('comunicado');
            }).length,
            avisos: todasConv.filter((c) => {
              const tipo = c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase() || '';
              const titulo = c.con_titulo?.toLowerCase() || '';
              return tipo.includes('aviso') || titulo.includes('aviso');
            }).length,
            seminarios: todosCursos.filter((c) =>
              c.tipo_curso_otro?.tipo_conv_curso_nombre?.toLowerCase().includes('seminario')
            ).length,
            cursos: todosCursos.filter(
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
        }
      } catch (error) {
        console.error('Error cargando nosotros:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    cargarTodo();
    return () => {
      isMounted = false;
    };
  }, []);

  const categoriesData = [
    { name: 'Convocatorias', count: counts.convocatorias, href: '/convocatorias', icon: FileText },
    { name: 'Comunicados', count: counts.comunicados, href: '/comunicados', icon: FileText },
    { name: 'Avisos', count: counts.avisos, href: '/avisos', icon: FileText },
    { name: 'Seminarios', count: counts.seminarios, href: '/seminarios', icon: Video },
    { name: 'Cursos', count: counts.cursos, href: '/cursos', icon: BookOpen },
    { name: 'Servicios', count: counts.servicios, href: '/servicios', icon: Briefcase },
    { name: 'Ofertas Académicas', count: counts.ofertas, href: '/ofertas', icon: Award },
    { name: 'Publicaciones', count: counts.publicaciones, href: '/publicaciones', icon: FileText },
    { name: 'Gaceta', count: counts.gacetas, href: '/gacetas', icon: FileText },
    { name: 'Eventos', count: counts.eventos, href: '/eventos', icon: Calendar },
    { name: 'Videos', count: counts.videos, href: '/videos', icon: Video },
    { name: 'Enlaces', count: counts.enlaces, href: '/enlaces', icon: LinkIcon },
  ].filter((cat) => cat.count > 0);

  if (loading) {
    return (
      <section className="py-20 bg-stone-50 border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-3 px-5 py-3 rounded-lg border border-stone-200 bg-white shadow-sm">
            <Loader2 className="w-5 h-5 text-stone-600 animate-spin" />
            <span className="text-stone-700 text-sm font-medium">
              Cargando información institucional...
            </span>
          </div>
        </div>
      </section>
    );
  }

  const institutionName =
    institucion?.institucion_nombre?.trim() || 'Área de Ciencias y Artes del Hábitat';
  const hasOrganigrama = isValidDocumentUrl(institucion?.institucion_organigrama);
  const orgUrl = hasOrganigrama ? utils.buildImageUrl(institucion!.institucion_organigrama!) : '';
  const isOrgPdf = /\.pdf(\?.*)?$/i.test(orgUrl);

  return (
    <section className="py-12 sm:py-16 lg:py-24 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Main Content Area (8 cols) */}
          <div className="lg:col-span-8 space-y-8 sm:space-y-12">
            {/* Sobre la Institución (desde API) */}
            {institucion?.institucion_sobre_ins?.trim() && (
              <article className="bg-white rounded-xl border border-stone-200 p-5 sm:p-8 lg:p-10 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block">
                      Identidad Institucional
                    </span>
                    <h3 className="text-2xl font-bold text-stone-900">
                      Sobre {institutionName}
                    </h3>
                  </div>
                </div>
                <RichOrPlainText
                  content={institucion.institucion_sobre_ins}
                  className="text-stone-700 text-base leading-relaxed space-y-4"
                />
              </article>
            )}

            {/* Historia (si la API la provee) */}
            {institucion?.institucion_historia?.trim() && (
              <article className="bg-white rounded-xl border border-stone-200 p-5 sm:p-8 lg:p-10 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                    <History className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block">
                      Trayectoria
                    </span>
                    <h3 className="text-2xl font-bold text-stone-900">
                      Reseña Histórica
                    </h3>
                  </div>
                </div>
                <RichOrPlainText
                  content={institucion.institucion_historia}
                  className="text-stone-700 text-base leading-relaxed space-y-4"
                />
              </article>
            )}

            {/* Objetivos y Perfil Profesional */}
            {institucion?.institucion_objetivos?.trim() && (
              <article className="bg-white rounded-xl border border-stone-200 p-5 sm:p-8 lg:p-10 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block">
                      Formación Académica
                    </span>
                    <h3 className="text-2xl font-bold text-stone-900">
                      Objetivos y Perfil Profesional
                    </h3>
                  </div>
                </div>
                <RichOrPlainText
                  content={institucion.institucion_objetivos}
                  className="text-stone-700 text-base leading-relaxed space-y-4"
                />
              </article>
            )}

            {/* Misión y Visión Side-by-Side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-stone-200 p-6 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-stone-900 text-white flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4" />
                  </div>
                  <h3 className="text-xl font-bold text-stone-900">Misión</h3>
                </div>
                <RichOrPlainText
                  content={institucion?.institucion_mision}
                  className="text-stone-700 text-sm sm:text-base leading-relaxed"
                />
              </div>

              <div className="bg-white rounded-xl border border-stone-200 p-6 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-stone-900 text-white flex items-center justify-center shrink-0">
                    <Eye className="w-4 h-4" />
                  </div>
                  <h3 className="text-xl font-bold text-stone-900">Visión</h3>
                </div>
                <RichOrPlainText
                  content={institucion?.institucion_vision}
                  className="text-stone-700 text-sm sm:text-base leading-relaxed"
                />
                {institucion?.institucion_link_video_vision?.trim() && (
                  <a
                    href={institucion.institucion_link_video_vision}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 hover:underline"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Ver canal audiovisual</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Organigrama Institucional */}
            <article className="bg-white rounded-xl border border-stone-200 p-5 sm:p-8 lg:p-10 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                    <Network className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block">
                      Estructura Jerárquica
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold text-stone-900">
                      Organigrama Institucional
                    </h3>
                  </div>
                </div>

                {hasOrganigrama && (
                  <a
                    href={`/documento?url=${encodeURIComponent(orgUrl)}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-sm hover:opacity-90 active:scale-95 transition-all"
                    style={{ backgroundColor: 'var(--color-primario, #2f4f7f)' }}
                  >
                    <Download className="w-4 h-4" />
                    <span>Abrir Documento</span>
                  </a>
                )}
              </div>

              <p className="text-stone-600 text-sm leading-relaxed mb-6 font-normal">
                Organigrama funcional oficial de {institutionName} — Universidad Pública de El Alto.
              </p>

              {hasOrganigrama ? (
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 sm:p-4 overflow-hidden">
                  {isOrgPdf ? (
                    <iframe
                      src={`/api/documento?url=${encodeURIComponent(orgUrl)}`}
                      title="Organigrama Institucional PDF"
                      className="w-full h-[340px] sm:h-[460px] lg:h-[520px] rounded-lg bg-white border border-stone-200"
                    />
                  ) : (
                    <img
                      src={orgUrl}
                      alt="Organigrama Institucional"
                      className="w-full max-h-[500px] object-contain rounded-lg bg-white p-2 border border-stone-200"
                    />
                  )}
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-dashed border-stone-300 bg-stone-50 text-center">
                  <Building2 className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-stone-800">
                    Organigrama en proceso de publicación
                  </p>
                  <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
                    El documento oficial estará disponible para consulta pública tan pronto se cargue en el sistema institucional.
                  </p>
                </div>
              )}
            </article>

            {/* Autoridades Section */}
            {autoridades.length > 0 && (
              <div className="bg-white rounded-xl border border-stone-200 p-5 sm:p-8 lg:p-10 shadow-sm">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block">
                      Equipo Directivo
                    </span>
                    <h3 className="text-2xl font-bold text-stone-900">
                      Nuestras Autoridades
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                  {autoridades.map((aut, idx) => {
                    const initials = aut.nombre_autoridad
                      ? aut.nombre_autoridad
                          .split(' ')
                          .filter((n) => n.length > 0)
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()
                      : 'AU';
                    const keyId = aut.id_autoridad || idx;
                    const showPhoto = Boolean(aut.foto_autoridad) && !brokenPhotos[keyId];

                    return (
                      <div
                        key={keyId}
                        className="bg-stone-50 rounded-lg border border-stone-200 overflow-hidden flex flex-col"
                      >
                        <div className="relative aspect-square bg-stone-100 border-b border-stone-200">
                          {showPhoto ? (
                            <img
                              src={utils.buildImageUrl(aut.foto_autoridad!)}
                              alt={aut.nombre_autoridad || ''}
                              className="w-full h-full object-cover object-top"
                              loading="lazy"
                              onError={() =>
                                setBrokenPhotos((prev) => ({ ...prev, [keyId]: true }))
                              }
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-stone-400">
                              <User className="w-10 h-10 stroke-1 mb-1 text-stone-300" />
                              <span className="text-base font-bold text-stone-400">
                                {initials}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="font-bold text-stone-900 text-sm leading-snug">
                              {aut.nombre_autoridad}
                            </h4>
                            <span className="text-xs font-semibold text-stone-600 block mt-1">
                              {aut.cargo_autoridad}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar (4 cols) */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm">
              <h3 className="text-xs uppercase tracking-widest font-semibold text-stone-900 pb-3 mb-4 border-b border-stone-100">
                Secciones Disponibles
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                {categoriesData.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <Link
                      key={cat.name}
                      href={cat.href}
                      className="group flex items-center justify-between p-2.5 rounded-lg hover:bg-stone-50 text-stone-700 hover:text-stone-900 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 text-sm font-medium">
                        <Icon className="w-4 h-4 text-stone-500 group-hover:text-stone-900" />
                        <span>{cat.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-stone-100 text-stone-700 group-hover:bg-stone-900 group-hover:text-white transition-colors">
                        {cat.count}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Quick Contact Card */}
            <div className="bg-stone-900 text-white rounded-xl p-6 shadow-sm">
              <h4 className="text-base font-bold mb-1">
                ¿Consultas Académicas?
              </h4>
              <p className="text-stone-400 text-xs sm:text-sm leading-relaxed mb-4">
                Comunícate con nuestras oficinas o visita nuestras instalaciones en el campus universitario.
              </p>
              <Link
                href="/contacto"
                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-lg bg-white text-stone-900 hover:bg-stone-100 font-semibold text-xs sm:text-sm transition-colors"
              >
                Canales de Atención
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
