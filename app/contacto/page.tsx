'use client';

import { useState, useEffect } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Facebook,
  Youtube,
  Twitter,
  Navigation,
  Loader2,
} from 'lucide-react';
import { api, type DescripcionInstitucion, type Ubicacion } from '@/lib/api';
import {
  extractSafeGoogleMapSrc,
  isValidPhone,
  resolveGoogleMapsExternalUrl,
} from '@/lib/utils';
import PageHero from '@/components/page-hero';

export default function ContactoPage() {
  const [institucion, setInstitucion] = useState<DescripcionInstitucion | null>(null);
  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const cargar = async () => {
      try {
        const [instData, contentData] = await Promise.all([
          api.institution.getCurrentPrincipal(),
          api.content.getAll(),
        ]);
        if (isMounted) {
          setInstitucion(instData);
          setUbicaciones(contentData.ubicacion || []);
        }
      } catch (error) {
        console.error('Error cargando contacto:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    cargar();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center bg-stone-50">
        <div className="inline-flex items-center gap-3 px-5 py-3 rounded-lg border border-stone-200 bg-white shadow-sm">
          <Loader2 className="w-5 h-5 text-stone-600 animate-spin" />
          <span className="text-stone-700 text-sm font-medium">
            Cargando información de contacto...
          </span>
        </div>
      </div>
    );
  }

  const c = institucion?.colorinstitucion?.[0];
  const heroColors = {
    primario: c?.color_primario || '#1c1917',
    secundario: c?.color_secundario || '#44403c',
    terciario: c?.color_terciario || '#78716c',
  };

  const primaryUbicacion =
    ubicaciones.find((u) => String(u.ubicacion_estado) === '1') || ubicaciones[0] || null;
  const coords = primaryUbicacion
    ? { lat: primaryUbicacion.ubicacion_latitud, lng: primaryUbicacion.ubicacion_longitud }
    : null;

  const mapSrc = extractSafeGoogleMapSrc(institucion?.institucion_api_google_map, coords);
  const externalMapUrl = resolveGoogleMapsExternalUrl(
    institucion?.institucion_api_google_map,
    coords,
    institucion?.institucion_direccion
  );

  const phone1 = isValidPhone(institucion?.institucion_telefono1)
    ? String(institucion?.institucion_telefono1)
    : null;
  const mobile1 = isValidPhone(institucion?.institucion_celular1)
    ? String(institucion?.institucion_celular1)
    : null;
  const mobile2 =
    isValidPhone(institucion?.institucion_celular2) &&
    String(institucion?.institucion_celular2) !== mobile1
      ? String(institucion?.institucion_celular2)
      : null;

  const email1 = (institucion?.institucion_correo1 || '').trim();
  const rawEmail2 = (institucion?.institucion_correo2 || '').trim();
  const email2 = rawEmail2 && rawEmail2.toLowerCase() !== email1.toLowerCase() ? rawEmail2 : '';

  const scheduleText = primaryUbicacion?.ubicacion_descripcion?.trim() || '';
  const showTwitter =
    Boolean(institucion?.institucion_twitter) &&
    !/facebook\.com/i.test(institucion!.institucion_twitter);

  return (
    <div className="min-h-screen bg-stone-50">
      <PageHero
        title="Canales de Contacto y Ubicación"
        breadcrumb="Contacto"
        colors={heroColors}
      />

      <section className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Contact Details (6 cols) */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <span className="text-xs uppercase tracking-widest font-semibold text-stone-500 block mb-1">
                  Atención Institucional
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                  {institucion?.institucion_nombre || 'Información y Canales Oficiales'}
                </h2>
                <p className="mt-2 text-stone-600 text-sm sm:text-base leading-relaxed">
                  Para consultas académicas, trámites administrativos e información general, comunícate a través de nuestras vías oficiales.
                </p>
              </div>

              {/* Main Address */}
              {institucion?.institucion_direccion && (
                <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0 mt-0.5">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block mb-1">
                        {primaryUbicacion?.ubicacion_titulo || 'Sede Académica'}
                      </span>
                      <p className="text-base sm:text-lg font-bold text-stone-900 leading-snug">
                        {institucion.institucion_direccion.trim()}
                      </p>
                      <p className="text-xs text-stone-500 mt-1">
                        Universidad Pública de El Alto — Bolivia
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Phones Grid */}
              {(phone1 || mobile1 || mobile2) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {phone1 && (
                    <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block mb-1">
                            Línea Telefónica
                          </span>
                          <a
                            href={`tel:${phone1}`}
                            className="text-base font-bold text-stone-900 hover:text-stone-700 transition-colors block"
                          >
                            {phone1}
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {mobile1 && (
                    <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block mb-1">
                            Celular / WhatsApp
                          </span>
                          <a
                            href={`https://wa.me/591${mobile1.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-base font-bold text-stone-900 hover:text-stone-700 transition-colors block"
                          >
                            {mobile1}
                          </a>
                          {mobile2 && (
                            <a
                              href={`https://wa.me/591${mobile2.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-semibold text-stone-600 hover:text-stone-900 transition-colors block mt-1"
                            >
                              {mobile2}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Emails Grid */}
              {(email1 || email2) && (
                <div className={`grid grid-cols-1 ${email2 ? 'sm:grid-cols-2' : ''} gap-4`}>
                  {email1 && (
                    <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block mb-1">
                            Correo Institucional
                          </span>
                          <a
                            href={`mailto:${email1}`}
                            className="text-sm font-bold text-stone-900 hover:text-stone-700 transition-colors truncate block"
                            title={email1}
                          >
                            {email1}
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {email2 && (
                    <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block mb-1">
                            Correo Secundario
                          </span>
                          <a
                            href={`mailto:${email2}`}
                            className="text-sm font-bold text-stone-900 hover:text-stone-700 transition-colors truncate block"
                            title={email2}
                          >
                            {email2}
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Attention Hours and Social Media */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {scheduleText && (
                  <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-sm flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-800 shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block mb-1">
                        Horario de Atención
                      </span>
                      <p className="text-sm font-bold text-stone-900 leading-snug">
                        {scheduleText}
                      </p>
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-sm flex flex-col justify-between">
                  <span className="text-xs uppercase tracking-wider font-semibold text-stone-500 block mb-2">
                    Redes Sociales Oficiales
                  </span>
                  <div className="flex items-center gap-2">
                    {institucion?.institucion_facebook && (
                      <a
                        href={institucion.institucion_facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center transition-colors"
                        aria-label="Facebook institucional"
                      >
                        <Facebook className="w-4 h-4" />
                      </a>
                    )}
                    {institucion?.institucion_youtube && (
                      <a
                        href={institucion.institucion_youtube}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center transition-colors"
                        aria-label="YouTube institucional"
                      >
                        <Youtube className="w-4 h-4" />
                      </a>
                    )}
                    {showTwitter && (
                      <a
                        href={institucion!.institucion_twitter}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center transition-colors"
                        aria-label="Twitter institucional"
                      >
                        <Twitter className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Map Column (6 cols) */}
            <div className="lg:col-span-6 space-y-4">
              <div>
                <span className="text-xs uppercase tracking-widest font-semibold text-stone-500 block mb-1">
                  Geolocalización
                </span>
                <h3 className="text-2xl font-bold text-stone-900 tracking-tight">
                  Ubicación en el Campus
                </h3>
              </div>

              <div className="rounded-xl overflow-hidden border border-stone-200 bg-white shadow-sm h-[420px] relative">
                {mapSrc ? (
                  <iframe
                    src={mapSrc}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="Mapa de ubicación institucional"
                  />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 text-stone-400">
                    <MapPin className="w-12 h-12 stroke-1 mb-2 text-stone-300" />
                    <p className="text-stone-700 font-bold text-base mb-1">
                      Mapa no disponible
                    </p>
                    <p className="text-stone-500 text-xs max-w-sm">
                      {institucion?.institucion_direccion ||
                        'Universidad Pública de El Alto, Villa Esperanza.'}
                    </p>
                  </div>
                )}
              </div>

              <a
                href={externalMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-medium text-sm transition-colors shadow-sm"
              >
                <Navigation className="w-4 h-4" />
                Abrir ubicación en Google Maps
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
