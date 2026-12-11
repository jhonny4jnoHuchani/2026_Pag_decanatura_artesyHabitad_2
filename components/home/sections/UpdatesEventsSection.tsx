"use client";

import { useRef, useState } from "react";
import { ArrowRight, CalendarDays, Clock3, MapPin, Tag } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { api, type Convocatoria } from "@/lib/api";
import { cleanPlainText } from "@/lib/utils";
import {
  ContentDetailModal,
  type ContentDetailData,
} from "@/components/content-detail-modal";
import type { HomeEvent } from "../data";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type ConvocatoriaWithPublicationDate = Convocatoria & {
  con_fecha_publicacion?: string;
  fecha_publicacion?: string;
  publication_date?: string;
  publishedAt?: string;
  createdAt?: string;
  fecha_creacion?: string;
  created_at?: string;
  published_at?: string;
  con_hora?: string;
  con_lugar?: string;
  evento_hora?: string;
  evento_lugar?: string;
};

const getPublicationDate = (item: Convocatoria) => {
  const notice = item as ConvocatoriaWithPublicationDate;
  return (
    notice.con_fecha_publicacion ||
    notice.fecha_publicacion ||
    notice.publication_date ||
    notice.published_at ||
    notice.publishedAt ||
    notice.created_at ||
    notice.createdAt ||
    notice.fecha_creacion ||
    ""
  );
};

const getNoticeHref = (item: Convocatoria) => {
  const tipo = (item.tipo_conv_comun?.tipo_conv_comun_titulo || "").toLowerCase();
  const titulo = (item.con_titulo || "").toLowerCase();
  if (tipo.includes("aviso") || titulo.includes("aviso")) return "/avisos";
  if (tipo.includes("convocatoria") || titulo.includes("convocatoria")) return "/convocatorias";
  return "/comunicados";
};

const dateTimestamp = (value: string) => {
  const isoDate = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDate) return new Date(Number(isoDate[1]), Number(isoDate[2]) - 1, Number(isoDate[3])).getTime();
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
};

const noticeDate = (value: string) => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return value;
  const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  return `${match[3]} ${months[Number(match[2]) - 1] ?? ""} ${match[1]}`;
};

export function UpdatesEventsSection({
  events,
  announcements,
  fallbackImage,
  loaded = true,
}: {
  events: HomeEvent[];
  announcements: Convocatoria[];
  fallbackImage?: string;
  loaded?: boolean;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [selectedDetail, setSelectedDetail] = useState<ContentDetailData | null>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.utils.toArray<HTMLElement>("[data-scroll-reveal]", sectionRef.current).forEach((element, index) => {
        gsap.fromTo(
          element,
          { autoAlpha: 0, y: 34 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            delay: Math.min(index * 0.07, 0.35),
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });
    },
    { scope: sectionRef, dependencies: [announcements.length, events.length], revertOnUpdate: true }
  );

  const sortedAnnouncements = [...announcements].sort((a, b) => {
    const dateA = dateTimestamp(getPublicationDate(a) || a.con_fecha_inicio) ?? 0;
    const dateB = dateTimestamp(getPublicationDate(b) || b.con_fecha_inicio) ?? 0;
    return dateB - dateA;
  });

  const today = new Date().setHours(0, 0, 0, 0);
  const datedEvents = events.map((event) => ({
    event,
    timestamp: dateTimestamp(event.sortDate || event.date),
    hasDirectImg: api.utils.isDirectRemoteUrl(event.img),
  }));
  const sortedEvents = [
    ...datedEvents
      .filter((item) => item.timestamp !== null && item.timestamp >= today)
      .sort((a, b) => a.timestamp! - b.timestamp!),
    ...datedEvents.filter((item) => item.timestamp === null),
    ...datedEvents
      .filter((item) => item.timestamp !== null && item.timestamp < today)
      .sort((a, b) => {
        if (b.timestamp! !== a.timestamp!) return b.timestamp! - a.timestamp!;
        return Number(b.hasDirectImg) - Number(a.hasDirectImg);
      }),
  ].map((item) => item.event);

  const resolveCardImage = (primary?: string | null) => {
    if (primary && !brokenImages[primary]) return primary;
    if (fallbackImage && !brokenImages[fallbackImage]) return fallbackImage;
    return "/images/portada.png";
  };

  const openNoticeDetail = (item: Convocatoria) => {
    const extra = item as ConvocatoriaWithPublicationDate;
    const rawImg = item.con_foto_portada ? api.utils.buildImageUrl(item.con_foto_portada) : null;
    const img = rawImg && !brokenImages[rawImg] ? rawImg : null;
    const category = item.tipo_conv_comun?.tipo_conv_comun_titulo || "Comunicado";
    const meta = [];

    if (item.con_fecha_inicio) {
      meta.push({
        label: "Fecha de inicio",
        value: noticeDate(item.con_fecha_inicio),
        icon: CalendarDays,
      });
    }
    if (item.con_fecha_fin && item.con_fecha_fin !== item.con_fecha_inicio) {
      meta.push({
        label: "Fecha límite",
        value: noticeDate(item.con_fecha_fin),
        icon: CalendarDays,
      });
    }
    if (extra.con_hora || extra.evento_hora) {
      meta.push({
        label: "Hora",
        value: extra.con_hora || extra.evento_hora || "",
        icon: Clock3,
      });
    }
    if (extra.con_lugar || extra.evento_lugar) {
      meta.push({
        label: "Lugar",
        value: extra.con_lugar || extra.evento_lugar || "",
        icon: MapPin,
      });
    }

    setSelectedDetail({
      badge: category,
      title: item.con_titulo,
      description: item.con_descripcion,
      image: img,
      meta,
      actions: [
        {
          label: `Ver sección ${category.toLowerCase()}`,
          href: getNoticeHref(item),
          variant: "secondary",
          kind: "link",
        },
      ],
    });
  };

  const openEventDetail = (event: HomeEvent) => {
    const img = event.img && !brokenImages[event.img] ? event.img : null;
    const meta = [];

    if (event.date) {
      meta.push({ label: "Fecha", value: event.date, icon: CalendarDays });
    }
    if (event.hour) {
      meta.push({ label: "Hora", value: event.hour, icon: Clock3 });
    }
    if (event.venue) {
      meta.push({ label: "Lugar", value: event.venue, icon: MapPin });
    }
    if (event.type) {
      meta.push({ label: "Tipo", value: event.type, icon: Tag });
    }

    setSelectedDetail({
      badge: event.type || "Evento",
      title: event.title,
      description: event.rawDescription || event.description,
      image: img,
      gallery: event.gallery,
      meta,
      actions: [
        {
          label: "Ver todos los eventos",
          href: "/eventos",
          variant: "secondary",
          kind: "link",
        },
      ],
    });
  };

  return (
    <section ref={sectionRef} className="section updates-reference" id="comunicados-eventos">
      <div className="updates-reference-grid">
        <div className="updates-reference-column">
          <h2 className="updates-reference-heading" data-scroll-reveal>
            COMUNICADOS Y CONVOCATORIAS
          </h2>
          <div className="updates-reference-list">
            {sortedAnnouncements.slice(0, 3).map((item) => {
              const publishedAt = getPublicationDate(item);
              const dateValue = publishedAt || item.con_fecha_inicio;
              const noticeImage = item.con_foto_portada
                ? api.utils.buildImageUrl(item.con_foto_portada)
                : "";
              const finalImage = resolveCardImage(noticeImage);
              const cleanDesc = cleanPlainText(item.con_descripcion);
              return (
                <article
                  className="updates-notice-card"
                  data-scroll-reveal
                  key={item.idconvocatorias}
                  role="button"
                  tabIndex={0}
                  aria-label={`Ver detalle completo: ${item.con_titulo}`}
                  onClick={() => openNoticeDetail(item)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openNoticeDetail(item);
                    }
                  }}
                >
                  <div className="updates-media-box">
                    <img
                      className="updates-media-blur"
                      src={finalImage}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                    />
                    <img
                      className="updates-notice-image"
                      src={finalImage}
                      alt={item.con_titulo}
                      loading="lazy"
                      onError={() => {
                        if (noticeImage) setBrokenImages((prev) => ({ ...prev, [noticeImage]: true }));
                      }}
                    />
                  </div>
                  <div className="updates-notice-content">
                    <div className="updates-notice-meta">
                      <span className="updates-notice-category">
                        {item.tipo_conv_comun?.tipo_conv_comun_titulo || "Comunicado"}
                      </span>
                      <time dateTime={dateValue}>
                        {publishedAt ? `Publicado ${noticeDate(dateValue)}` : noticeDate(dateValue)}
                      </time>
                    </div>
                    <h3>{item.con_titulo}</h3>
                    {cleanDesc && <p>{cleanDesc}</p>}
                    <div className="updates-notice-details">
                      {item.con_fecha_inicio && (
                        <span>
                          <i>
                            <CalendarDays size={15} />
                          </i>
                          <b>Fecha:</b> {noticeDate(item.con_fecha_inicio)}
                          {item.con_fecha_fin && item.con_fecha_fin !== item.con_fecha_inicio
                            ? ` - ${noticeDate(item.con_fecha_fin)}`
                            : ""}
                        </span>
                      )}
                      {((item as ConvocatoriaWithPublicationDate).con_hora ||
                        (item as ConvocatoriaWithPublicationDate).evento_hora) && (
                        <span>
                          <i>
                            <Clock3 size={15} />
                          </i>
                          <b>Hora:</b>{" "}
                          {(item as ConvocatoriaWithPublicationDate).con_hora ||
                            (item as ConvocatoriaWithPublicationDate).evento_hora}
                        </span>
                      )}
                      {((item as ConvocatoriaWithPublicationDate).con_lugar ||
                        (item as ConvocatoriaWithPublicationDate).evento_lugar) && (
                        <span>
                          <i>
                            <MapPin size={15} />
                          </i>
                          <b>Lugar:</b>{" "}
                          {(item as ConvocatoriaWithPublicationDate).con_lugar ||
                            (item as ConvocatoriaWithPublicationDate).evento_lugar}
                        </span>
                      )}
                    </div>
                    <span className="updates-open-detail">
                      Ver detalle completo <ArrowRight size={13} />
                    </span>
                  </div>
                </article>
              );
            })}
            {!announcements.length && (
              <p className="updates-reference-empty" data-scroll-reveal>
                {loaded
                  ? "No hay comunicados o convocatorias publicados por el momento."
                  : "Cargando comunicados y convocatorias..."}
              </p>
            )}
          </div>
          <a className="updates-reference-more" data-scroll-reveal href="/comunicados">
            VER M&#193;S COMUNICADOS <ArrowRight size={15} />
          </a>
        </div>

        <div className="updates-reference-column">
          <h2 className="updates-reference-heading" data-scroll-reveal>
            EVENTOS
          </h2>
          <div className="updates-reference-list">
            {sortedEvents.slice(0, 3).map((event, index) => {
              const eventImg = resolveCardImage(event.img);
              return (
                <article
                  className="updates-event-card"
                  data-scroll-reveal
                  key={`${event.id || event.title}-${index}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Ver detalle del evento: ${event.title}`}
                  onClick={() => openEventDetail(event)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openEventDetail(event);
                    }
                  }}
                >
                  <div className="updates-event-copy">
                    <h3>{event.title}</h3>
                    <time>
                      <CalendarDays size={13} /> {event.date}
                    </time>
                    {event.hour && (
                      <span>
                        <Clock3 size={13} /> {event.hour}
                      </span>
                    )}
                    {event.venue && (
                      <span>
                        <MapPin size={13} /> {event.venue}
                      </span>
                    )}
                    {event.description && <p>{event.description}</p>}
                    <span className="updates-open-detail">
                      Ver detalle <ArrowRight size={12} />
                    </span>
                  </div>
                  <div className="updates-event-media">
                    <img
                      className="updates-media-blur"
                      src={eventImg}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                    />
                    <img
                      className="updates-event-img"
                      src={eventImg}
                      alt={event.title}
                      loading="lazy"
                      onError={() => {
                        if (event.img) setBrokenImages((prev) => ({ ...prev, [event.img]: true }));
                      }}
                    />
                  </div>
                </article>
              );
            })}
            {!events.length && (
              <p className="updates-reference-empty" data-scroll-reveal>
                {loaded
                  ? "No hay eventos registrados por el momento."
                  : "Cargando eventos institucionales..."}
              </p>
            )}
          </div>
          <a className="updates-reference-more" data-scroll-reveal href="/eventos">
            VER M&#193;S EVENTOS <ArrowRight size={15} />
          </a>
        </div>
      </div>

      <ContentDetailModal item={selectedDetail} onClose={() => setSelectedDetail(null)} />
    </section>
  );
}
