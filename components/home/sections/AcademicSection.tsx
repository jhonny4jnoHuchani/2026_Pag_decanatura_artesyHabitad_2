"use client";

import { ArrowUpRight, Clock3, Facebook, Globe, Mail, MapPin, Phone, Twitter, Youtube } from "lucide-react";
import {
  DEFAULT_INSTITUCION,
  type DescripcionInstitucion,
  type LinkExterno,
  type Ubicacion,
} from "@/lib/api";
import {
  extractSafeGoogleMapSrc,
  isValidPhone,
  resolveGoogleMapsExternalUrl,
} from "@/lib/utils";

function classifySocial(url: string, fallbackKind: "facebook" | "youtube" | "twitter") {
  const lower = url.toLowerCase();
  if (lower.includes("facebook.com") || lower.includes("fb.com")) {
    return { label: "Facebook", detail: "Noticias y actividades", Icon: Facebook, kind: "facebook" };
  }
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return { label: "YouTube", detail: "Videos institucionales", Icon: Youtube, kind: "youtube" };
  }
  if (lower.includes("twitter.com") || lower.includes("x.com")) {
    return { label: "X / Twitter", detail: "Actualizaciones", Icon: Twitter, kind: "twitter" };
  }
  if (fallbackKind === "facebook") {
    return { label: "Facebook", detail: "Noticias y actividades", Icon: Facebook, kind: "facebook" };
  }
  if (fallbackKind === "youtube") {
    return { label: "YouTube", detail: "Videos institucionales", Icon: Youtube, kind: "youtube" };
  }
  return { label: "Canal Oficial", detail: "Actualizaciones", Icon: Globe, kind: "twitter" };
}

export function AcademicSection({
  institution,
  ubicaciones = [],
  links = [],
}: {
  institution: DescripcionInstitucion;
  ubicaciones?: Ubicacion[];
  links?: LinkExterno[];
}) {
  const primaryUbicacion =
    ubicaciones.find((u) => String(u.ubicacion_estado) === "1") || ubicaciones[0] || null;
  const coords = primaryUbicacion
    ? { lat: primaryUbicacion.ubicacion_latitud, lng: primaryUbicacion.ubicacion_longitud }
    : null;

  const institutionName = institution.institucion_nombre || DEFAULT_INSTITUCION.institucion_nombre;
  const address = (
    institution.institucion_direccion || DEFAULT_INSTITUCION.institucion_direccion
  ).trim();

  const phone1 = isValidPhone(institution.institucion_telefono1)
    ? String(institution.institucion_telefono1)
    : null;
  const phone2 =
    isValidPhone(institution.institucion_telefono2) &&
    String(institution.institucion_telefono2) !== phone1
      ? String(institution.institucion_telefono2)
      : null;
  const mobile1 = isValidPhone(institution.institucion_celular1)
    ? String(institution.institucion_celular1)
    : null;
  const mobile2 =
    isValidPhone(institution.institucion_celular2) &&
    String(institution.institucion_celular2) !== mobile1
      ? String(institution.institucion_celular2)
      : null;

  const mainEmail = (institution.institucion_correo1 || "").trim();
  const rawSecondaryEmail = (institution.institucion_correo2 || "").trim();
  const secondaryEmail =
    rawSecondaryEmail && rawSecondaryEmail.toLowerCase() !== mainEmail.toLowerCase()
      ? rawSecondaryEmail
      : "";

  const scheduleText = primaryUbicacion?.ubicacion_descripcion?.trim() || "";

  const mapSrc = extractSafeGoogleMapSrc(institution.institucion_api_google_map, coords);
  const mapLink = resolveGoogleMapsExternalUrl(
    institution.institucion_api_google_map,
    coords,
    address
  );

  const seenUrls = new Set<string>();
  const rawSocialCandidates: Array<{ url?: string | null; fallback: "facebook" | "youtube" | "twitter" }> = [
    { url: institution.institucion_facebook, fallback: "facebook" },
    { url: institution.institucion_youtube, fallback: "youtube" },
    { url: institution.institucion_twitter, fallback: "twitter" },
  ];

  const socials = rawSocialCandidates
    .map(({ url, fallback }) => {
      const clean = (url || "").trim();
      if (!clean || clean === "#" || seenUrls.has(clean.toLowerCase())) return null;
      seenUrls.add(clean.toLowerCase());
      return { ...classifySocial(clean, fallback), href: clean };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  // Agregar enlaces externos útiles si no están ya listados (ej. Campus Virtual, Inscripciones)
  const extraPortals = links
    .filter((lnk) => {
      const clean = (lnk.url_link || "").trim();
      if (!clean || seenUrls.has(clean.toLowerCase())) return false;
      if (/facebook\.com/i.test(clean) && socials.some((s) => s.kind === "facebook")) return false;
      return true;
    })
    .slice(0, 2)
    .map((lnk) => ({
      label: lnk.nombre,
      detail: lnk.tipo || "Enlace institucional",
      href: lnk.url_link,
      Icon: Globe,
      kind: "twitter",
    }));

  const digitalChannels = [...socials, ...extraPortals];

  return (
    <section className="contact-section" id="contacto" aria-labelledby="contact-title">
      <div className="contact-shell">
        <header className="contact-heading reveal">
          <h2 id="contact-title">
            CONTACTO <em>INSTITUCIONAL</em>
          </h2>
          <p>Encuentra los canales oficiales y la ubicación de {institutionName}.</p>
        </header>

        <div className="contact-main">
          <a className="contact-card contact-address" href={mapLink} target="_blank" rel="noreferrer">
            <span className="contact-icon contact-icon-map">
              <MapPin size={22} strokeWidth={2.3} />
            </span>
            <span className="contact-card-copy">
              <small>{primaryUbicacion?.ubicacion_titulo?.toUpperCase() || "SEDE ACADÉMICA"}</small>
              <strong>{address}</strong>
              <span>Universidad Pública de El Alto · Bolivia</span>
            </span>
            <ArrowUpRight className="contact-card-arrow" size={18} />
          </a>

          {(phone1 || phone2 || mobile1 || mobile2 || scheduleText) && (
            <article className="contact-card contact-phone-card">
              <span className="contact-icon contact-icon-phone">
                <Phone size={21} strokeWidth={2.3} />
              </span>
              <div className="contact-card-copy">
                <small>ATENCIÓN TELEFÓNICA</small>
                <div className="contact-phone-links">
                  {phone1 && (
                    <a href={`tel:${phone1}`}>
                      <strong>{phone1}</strong>
                      <span>Línea institucional</span>
                    </a>
                  )}
                  {phone2 && (
                    <a href={`tel:${phone2}`}>
                      <strong>{phone2}</strong>
                      <span>Teléfono alternativo</span>
                    </a>
                  )}
                  {mobile1 && (
                    <a
                      href={`https://wa.me/591${mobile1.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <strong>{mobile1}</strong>
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {mobile2 && (
                    <a
                      href={`https://wa.me/591${mobile2.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <strong>{mobile2}</strong>
                      <span>Celular / WhatsApp</span>
                    </a>
                  )}
                </div>
                {scheduleText && (
                  <span className="contact-hours-pill">
                    <Clock3 size={12} /> {scheduleText}
                  </span>
                )}
              </div>
            </article>
          )}

          {mainEmail && (
            <article className="contact-card contact-email-card">
              <span className="contact-icon contact-icon-mail">
                <Mail size={21} strokeWidth={2.2} />
              </span>
              <div className="contact-card-copy">
                <small>CORREO ELECTRÓNICO</small>
                <a href={`mailto:${mainEmail}`}>
                  <strong>{mainEmail}</strong>
                </a>
                {secondaryEmail && (
                  <a href={`mailto:${secondaryEmail}`}>
                    <span>{secondaryEmail}</span>
                  </a>
                )}
              </div>
              <ArrowUpRight className="contact-card-arrow" size={18} />
            </article>
          )}

          {digitalChannels.length > 0 && (
            <article className="contact-card contact-social-card">
              <span className="contact-icon contact-icon-social">
                <ArrowUpRight size={21} strokeWidth={2.2} />
              </span>
              <div className="contact-card-copy">
                <small>CANALES DIGITALES</small>
                <strong className="contact-social-title">Síguenos y accede</strong>
                <div className="contact-social-list">
                  {digitalChannels.map(({ label, detail, href, Icon, kind }) => (
                    <a
                      key={`${label}-${href}`}
                      className={`contact-social-link ${kind}`}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="contact-social-icon">
                        <Icon size={16} strokeWidth={2.2} />
                      </span>
                      <span>
                        <strong>{label}</strong>
                        <small>{detail}</small>
                      </span>
                      <ArrowUpRight className="contact-social-arrow" size={15} />
                    </a>
                  ))}
                </div>
              </div>
            </article>
          )}
        </div>

        <aside className="contact-location">
          <div className="contact-map-heading">
            <p className="contact-kicker">
              <span /> GEOLOCALIZACIÓN
            </p>
            <h3>
              Ubicación en
              <br />
              <em>el campus</em>
            </h3>
          </div>
          <figure className="contact-map-figure">
            <div className="contact-map-frame">
              {mapSrc ? (
                <iframe
                  src={mapSrc}
                  title={`Ubicación de ${institutionName}`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="contact-map-fallback">
                  <MapPin size={38} />
                  <strong>Universidad Pública de El Alto</strong>
                  <span>{address}</span>
                </div>
              )}
            </div>
            <a className="contact-map-link" href={mapLink} target="_blank" rel="noreferrer">
              <MapPin size={17} /> Abrir ubicación en Google Maps <ArrowUpRight size={16} />
            </a>
          </figure>
        </aside>
      </div>
    </section>
  );
}
