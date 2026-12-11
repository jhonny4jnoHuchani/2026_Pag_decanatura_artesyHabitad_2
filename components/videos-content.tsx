'use client';

import { useState, useEffect } from 'react';
import {
  Play,
  FileText,
  ExternalLink,
  TrendingUp,
  Award,
  Briefcase,
  Calendar
} from 'lucide-react';
import { api, Video } from '@/lib/api';

interface VideosContentProps {
  colors: {
    primario: string;
    secundario: string;
    terciario: string;
  };
}

export default function VideosContent({ colors }: VideosContentProps) {
  const [videos, setVideos] = useState<Video[]>([]);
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
    enlaces: 0
  });

  useEffect(() => {
    const cargarTodo = async () => {
      try {
        const [eventsData, resourcesData, contentData] = await Promise.all([
          api.events.getAll(),
          api.resources.getAll(),
          api.content.getAll()
        ]);

        setVideos(contentData.upea_videos || []);

        setCounts({
          convocatorias: (eventsData.convocatorias || []).filter((c: any) =>
            c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase().includes('convocatoria')
          ).length,
          comunicados: (eventsData.convocatorias || []).filter((c: any) =>
            c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase().includes('comunicado')
          ).length,
          avisos: (eventsData.convocatorias || []).filter((c: any) =>
            c.tipo_conv_comun?.tipo_conv_comun_titulo?.toLowerCase().includes('aviso')
          ).length,
          seminarios: (eventsData.cursos || []).filter((c: any) =>
            c.tipo_curso_otro?.tipo_conv_curso_nombre?.toLowerCase().includes('seminario')
          ).length,
          cursos: (eventsData.cursos || []).filter((c: any) =>
            !c.tipo_curso_otro?.tipo_conv_curso_nombre?.toLowerCase().includes('seminario')
          ).length,
          servicios: (eventsData.serviciosCarrera || []).length,
          ofertas: (eventsData.ofertasAcademicas || []).length,
          publicaciones: (resourcesData.upea_publicaciones || []).length,
          gacetas: (eventsData.upea_gaceta_universitaria || []).length,
          eventos: (eventsData.upea_evento || []).length,
          videos: (contentData.upea_videos || []).length,
          enlaces: (resourcesData.linksExternoInterno || []).filter((l: any) => l.estado === 1).length,
        });
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };

    cargarTodo();
  }, []);

  const getYouTubeId = (url: string): string | null => {
    if (!url) return null;

    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([^&\n?#]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);

      if (match && match[1]) {
        return match[1].split('&')[0].split('?')[0];
      }
    }

    return null;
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
  ].filter(cat => cat.count > 0);

  if (loading) {
    return (
      <section className="py-24 bg-white min-h-screen flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute left-1/2 top-[-8rem] h-[130%] w-[48rem] origin-top -translate-x-[88%] -rotate-[30deg] rounded-full blur-[80px] opacity-65"
            style={{
              background: `linear-gradient(180deg, ${colors.primario}99 0%, ${colors.secundario}55 42%, transparent 80%)`,
            }}
          />

          <div
            className="absolute left-1/2 top-[-8rem] h-[130%] w-[48rem] origin-top -translate-x-[12%] rotate-[30deg] rounded-full blur-[80px] opacity-65"
            style={{
              background: `linear-gradient(180deg, ${colors.terciario}99 0%, ${colors.primario}55 42%, transparent 80%)`,
            }}
          />

          <div className="absolute inset-0 bg-white/45" />

          <div className="absolute inset-0 opacity-[0.045] bg-[linear-gradient(rgba(15,23,42,0.45)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.45)_1px,transparent_1px)] bg-[size:72px_72px]" />
        </div>

        <div className="relative z-10 flex items-center gap-4 px-7 py-5 rounded-3xl border border-white/80 bg-white/75 backdrop-blur-xl shadow-2xl shadow-slate-300/40">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center border"
            style={{
              color: colors.primario,
              borderColor: `${colors.primario}55`,
              backgroundColor: `${colors.primario}12`,
              boxShadow: `0 18px 40px ${colors.primario}25`,
            }}
          >
            <Play className="w-7 h-7 animate-pulse" />
          </div>

          <div>
            <p className="text-slate-900 text-lg font-black">Cargando videos</p>
            <p className="text-slate-500 text-sm">Preparando contenido multimedia...</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 sm:py-16 lg:py-24 px-4 sm:px-6 relative overflow-hidden bg-white">
      
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-0"
          style={{
            background: `
              linear-gradient(135deg, ${colors.primario}24 0%, rgba(255,255,255,0.78) 36%, ${colors.terciario}24 100%)
            `,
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

          <div
            className="absolute left-1/2 top-[12%] h-[38rem] w-[38rem] -translate-x-1/2 rounded-full blur-[95px] opacity-65"
            style={{
              background: `radial-gradient(circle, ${colors.secundario}99 0%, ${colors.primario}45 38%, transparent 72%)`,
            }}
          />
        </div>

        <div
          className="absolute top-10 -left-40 w-[36rem] h-[36rem] rounded-full blur-3xl opacity-30"
          style={{ backgroundColor: colors.primario }}
        />

        <div
          className="absolute bottom-10 -right-40 w-[36rem] h-[36rem] rounded-full blur-3xl opacity-30"
          style={{ backgroundColor: colors.terciario }}
        />

        <div className="absolute inset-0 bg-white/38" />

        <div className="absolute inset-0 opacity-[0.045] bg-[linear-gradient(rgba(15,23,42,0.45)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.45)_1px,transparent_1px)] bg-[size:72px_72px]" />

        <div
          className="absolute inset-0 opacity-[0.055]"
          style={{
            backgroundImage: `
              linear-gradient(90deg, transparent 0 22%, ${colors.primario} 22.15%, transparent 22.3%),
              linear-gradient(0deg, transparent 0 36%, ${colors.terciario} 36.15%, transparent 36.3%),
              linear-gradient(90deg, transparent 0 72%, ${colors.secundario} 72.15%, transparent 72.3%)
            `,
            backgroundSize: '260px 260px, 320px 320px, 420px 420px',
          }}
        />

        <div className="hidden sm:block absolute left-8 top-8 w-12 h-12 border-l-2 border-t-2 border-slate-400/45" />
        <div className="hidden sm:block absolute right-8 top-8 w-12 h-12 border-r-2 border-t-2 border-slate-400/45" />
        <div className="hidden sm:block absolute left-8 bottom-8 w-12 h-12 border-l-2 border-b-2 border-slate-400/45" />
        <div className="hidden sm:block absolute right-8 bottom-8 w-12 h-12 border-r-2 border-b-2 border-slate-400/45" />
      </div>

      <div className="container mx-auto max-w-7xl relative z-10">
        
        <div className="text-center mb-14">
          <div
            className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full border backdrop-blur-xl mb-6"
            style={{
              borderColor: `${colors.primario}35`,
              backgroundColor: `${colors.primario}10`,
              boxShadow: `0 18px 45px ${colors.primario}18`,
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{
                backgroundColor: colors.primario,
                boxShadow: `0 0 16px ${colors.primario}`,
              }}
            />

            <span className="text-xs sm:text-sm font-black tracking-[0.28em] uppercase text-slate-700">
              Contenido multimedia
            </span>
          </div>
          <div className="flex items-center justify-center gap-4 mt-7">
            <div
              className="h-px w-20 sm:w-32"
              style={{
                background: `linear-gradient(90deg, transparent, ${colors.primario})`,
              }}
            />

            <span
              className="px-4 py-1.5 rounded-full text-xs font-black tracking-[0.25em] uppercase border bg-white/70 backdrop-blur-xl"
              style={{
                color: colors.primario,
                borderColor: `${colors.primario}35`,
              }}
            >
              Multimedia
            </span>

            <div
              className="h-px w-20 sm:w-32"
              style={{
                background: `linear-gradient(90deg, ${colors.terciario}, transparent)`,
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
          
          <div className="lg:col-span-3 space-y-8">
            {videos.length === 0 ? (
              <div className="relative overflow-hidden rounded-[2rem] border bg-white/78 backdrop-blur-xl p-16 text-center shadow-2xl shadow-slate-300/30">
                <div
                  className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-25"
                  style={{ backgroundColor: colors.primario }}
                />

                <Play
                  className="w-16 h-16 mx-auto mb-5 opacity-70"
                  style={{ color: colors.primario }}
                />

                <h3 className="text-2xl font-black text-slate-900 mb-2">
                  No hay videos disponibles
                </h3>

                <p className="text-slate-500">
                  Pronto subiremos nuevo contenido.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-7">
                {videos.map((video, index) => {
                  const videoId = getYouTubeId(video.video_enlace);

                  return (
                    <div
                      key={video.video_id}
                      className="group relative overflow-hidden rounded-[2rem] border bg-white/78 backdrop-blur-xl transition-all duration-500 hover:-translate-y-3"
                      style={{
                        borderColor: `${colors.primario}28`,
                        boxShadow: `0 24px 70px rgba(15,23,42,0.10), 0 18px 45px ${colors.primario}12, inset 0 1px 0 rgba(255,255,255,0.90)`,
                      }}
                    >
                      <div
                        className="absolute inset-0 opacity-[0.08] pointer-events-none"
                        style={{
                          backgroundImage: `
                            linear-gradient(rgba(15,23,42,0.18) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(15,23,42,0.18) 1px, transparent 1px)
                          `,
                          backgroundSize: '42px 42px',
                        }}
                      />

                      <div
                        className="absolute -top-24 -right-24 h-56 w-56 rounded-full blur-3xl opacity-20 transition-opacity duration-500 group-hover:opacity-35"
                        style={{ backgroundColor: colors.terciario }}
                      />

                      <span
                        className="absolute top-5 right-5 z-20 text-5xl font-black leading-none opacity-10"
                        style={{ color: colors.primario }}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
 
                      <div
                        className="relative z-10 aspect-video cursor-pointer overflow-hidden rounded-t-[2rem] bg-white"
                        onClick={() => {
                          if (video.video_enlace) {
                            window.open(video.video_enlace, '_blank', 'noopener,noreferrer');
                          }
                        }}
                      >
                        {videoId ? (
                          <>
                            <img
                              src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                              alt={video.video_titulo}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
                              }}
                            />

                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-950/10 to-transparent" />
                          </>
                        ) : (
                          <div
                            className="w-full h-full flex items-center justify-center"
                            style={{
                              background: `linear-gradient(135deg, ${colors.primario}18, ${colors.terciario}14)`,
                            }}
                          >
                            <Play
                              className="w-14 h-14 opacity-60"
                              style={{ color: colors.primario }}
                            />
                          </div>
                        )}
 
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div
                            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/92 backdrop-blur-sm border-4 border-white flex items-center justify-center group-hover:scale-110 transition-all shadow-xl"
                            style={{
                              boxShadow: `0 16px 35px ${colors.primario}28`,
                            }}
                          >
                            <ExternalLink className="w-7 h-7 text-slate-900" />
                          </div>
                        </div>

                        <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-red-600 text-white text-xs font-black flex items-center gap-1 shadow-lg">
                          <Play className="w-3 h-3" fill="white" />
                          YouTube
                        </span>
                      </div>
 
                      <div className="relative z-10 p-5">
                        <span
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black text-white mb-3"
                          style={{
                            background: `linear-gradient(135deg, ${colors.primario}, ${colors.terciario})`,
                          }}
                        >
                          <Play className="w-3 h-3" fill="white" />
                          Video
                        </span>

                        <h3 className="text-xl font-black text-slate-900 line-clamp-2 mb-2 leading-tight">
                          {video.video_titulo}
                        </h3>

                        <p className="text-slate-600 text-sm line-clamp-2 leading-relaxed">
                          {video.video_breve_descripcion}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          
          <div className="lg:col-span-1">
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
                      className="group flex items-center justify-between p-4 rounded-2xl border bg-white/72 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1"
                      style={{
                        borderColor: `${colors.primario}24`,
                        boxShadow: `0 14px 35px rgba(15,23,42,0.08)`,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-10 h-10 rounded-xl flex items-center justify-center border bg-white group-hover:scale-110 transition-transform"
                          style={{
                            color: colors.primario,
                            borderColor: `${colors.primario}30`,
                          }}
                        >
                          <Icon className="w-5 h-5" />
                        </span>

                        <span className="text-sm font-bold text-slate-700 group-hover:text-slate-950">
                          {cat.name}
                        </span>
                      </div>

                      <span
                        className="px-2.5 py-0.5 rounded-full text-xs font-black text-white"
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
                className="p-6 rounded-[1.5rem] border bg-white/72 backdrop-blur-xl text-center"
                style={{
                  borderColor: `${colors.primario}30`,
                  boxShadow: `0 20px 50px ${colors.primario}12`,
                }}
              >
                <Play className="w-10 h-10 mx-auto mb-3" style={{ color: colors.primario }} />

                <p className="text-sm text-slate-500 mb-3">
                  Mira más contenido académico e institucional.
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
          </div>
        </div>
      </div>
    </section>
  );
}