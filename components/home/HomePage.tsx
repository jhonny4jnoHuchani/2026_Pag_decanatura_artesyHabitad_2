"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  api,
  DEFAULT_INSTITUCION,
  type Autoridad,
  type CarreraEnriquecida,
  type Convocatoria,
  type DescripcionInstitucion,
  type LinkExterno,
  type Portada,
  type Publicacion,
  type Ubicacion,
} from "@/lib/api";
import { cleanPlainText } from "@/lib/utils";
import type { HomeEvent } from "./data";
import { CoverSection } from "./sections/CoverSection";
import { GallerySection } from "./sections/GallerySection";
import { AreasSection, type HomeStats } from "./sections/AreasSection";
import { FacultySection } from "./sections/FacultySection";
import { ManifestoSection } from "./sections/ManifestoSection";
import { AcademicSection } from "./sections/AcademicSection";
import { UpdatesEventsSection } from "./sections/UpdatesEventsSection";
import { SiteFooterSection } from "./sections/SiteFooterSection";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const INITIAL_STATS: HomeStats = {
  convocatorias: 0,
  eventos: 0,
  cursosYOfertas: 0,
  publicacionesYServicios: 0,
};

export default function HomePage() {
  const root = useRef<HTMLElement>(null);
  const [events, setEvents] = useState<HomeEvent[]>([]);
  const [institution, setInstitution] = useState<DescripcionInstitucion>(DEFAULT_INSTITUCION);
  const [portadas, setPortadas] = useState<Portada[]>([]);
  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [authorities, setAuthorities] = useState<Autoridad[]>([]);
  const [publicaciones, setPublicaciones] = useState<Publicacion[]>([]);
  const [links, setLinks] = useState<LinkExterno[]>([]);
  const [careers, setCareers] = useState<CarreraEnriquecida[]>([]);
  const [announcements, setAnnouncements] = useState<Convocatoria[]>([]);
  const [stats, setStats] = useState<HomeStats>(INITIAL_STATS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.institution.getCurrentPrincipal(),
      api.content.getAll(),
      api.resources.getAll(),
      api.events.getAll(),
      api.area.getCarrerasDelArea(),
    ])
      .then(([institutionData, contentData, resourceData, eventData, careerData]) => {
        if (!mounted) return;
        setInstitution(institutionData);
        setPortadas(contentData.portada || []);
        setUbicaciones(contentData.ubicacion || []);
        setAuthorities(contentData.autoridad || []);
        setPublicaciones(resourceData.upea_publicaciones || []);
        setLinks((resourceData.linksExternoInterno || []).filter((link) => link.estado === 1));

        const institutionName = (institutionData.institucion_nombre || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();
        setCareers(
          (careerData || []).filter((career) => {
            const name = (career.nombre_simple || career.carrera || "")
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase();
            return (
              career.institucion_id !== institutionData.institucion_id &&
              name !== institutionName &&
              !name.includes("ciencias y artes del habitat")
            );
          })
        );

        const convocatorias = eventData.convocatorias || [];
        const rawEvents = eventData.upea_evento || [];
        setAnnouncements(convocatorias);

        const primaryPortadaUrl = contentData.portada?.[0]?.portada_imagen
          ? api.utils.buildImageUrl(contentData.portada[0].portada_imagen)
          : "";

        setEvents(
          rawEvents.map((event, index) => {
            const rawImg = event.evento_imagen?.trim() || "";
            const img = rawImg
              ? api.utils.isDirectRemoteUrl(rawImg)
                ? rawImg
                : api.utils.buildImageUrl(rawImg)
              : primaryPortadaUrl;
            const gallery = Array.isArray(event.galeria)
              ? event.galeria
                  .map((g: any) =>
                    typeof g === "string"
                      ? api.utils.buildImageUrl(g)
                      : g?.galeria_imagen
                        ? api.utils.buildImageUrl(g.galeria_imagen)
                        : ""
                  )
                  .filter(Boolean)
              : [];
            return {
              id: event.evento_id,
              title: event.evento_titulo || "Evento institucional",
              type: event.tipo_evento || "EVENTO",
              date: event.evento_fecha ? api.utils.formatDate(event.evento_fecha) : "Por definir",
              sortDate: event.evento_fecha || undefined,
              publishedAt:
                event.evento_fecha_publicacion || event.fecha_publicacion || event.created_at,
              venue: (event.evento_lugar || "").trim(),
              hour: (event.evento_hora || "").trim(),
              description: cleanPlainText(event.evento_descripcion),
              rawDescription: event.evento_descripcion || "",
              price: String(index + 1).padStart(2, "0"),
              tag: event.tipo_evento || "EVENTO",
              img,
              gallery,
              tone: "clay",
            };
          })
        );

        setStats({
          convocatorias: convocatorias.length,
          eventos: rawEvents.length,
          cursosYOfertas:
            (eventData.cursos || []).length + (eventData.ofertasAcademicas || []).length,
          publicacionesYServicios:
            (resourceData.upea_publicaciones || []).length +
            (eventData.serviciosCarrera || []).length,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const raf = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(raf);
  }, [loaded, events.length, announcements.length, authorities.length, portadas.length]);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(".cover-script, .cover-rule, .cover-prefix", {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        delay: 0.08,
        ease: "power3.out",
      });
      gsap.from(".cover-center h1", {
        y: 34,
        opacity: 0,
        duration: 0.95,
        delay: 0.22,
        ease: "power4.out",
      });
      gsap.from(".cover-university, .cover-copy, .cover-actions", {
        y: 16,
        opacity: 0,
        duration: 0.7,
        stagger: 0.12,
        delay: 0.5,
        ease: "power3.out",
      });
      gsap.from(".cover-disciplines a", {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        delay: 0.7,
        ease: "power3.out",
      });
      gsap.from(".cover-institution-seal", {
        scale: 0.82,
        opacity: 0,
        duration: 0.85,
        delay: 0.08,
        ease: "back.out(1.4)",
        clearProps: "transform,opacity",
      });
      gsap.from(".cover-physics-bar", {
        x: 18,
        opacity: 0,
        duration: 0.7,
        delay: 0.45,
        ease: "power3.out",
      });
      gsap.from(".cover-scroll", {
        y: -8,
        opacity: 0,
        duration: 0.6,
        delay: 0.95,
        ease: "power2.out",
      });
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) =>
        gsap.from(el, {
          y: 55,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        })
      );
      gsap.fromTo(
        ".gallery-main-frame",
        { y: () => -window.innerHeight, rotation: 8, scale: 0.82 },
        {
          y: 0,
          rotation: 0,
          scale: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: ".gallery-showcase",
            start: "top 78%",
            end: "top 18%",
            scrub: 0.9,
          },
        }
      );
      gsap.utils.toArray<HTMLElement>(".gallery-art").forEach((el, i) =>
        gsap.fromTo(
          el,
          { y: 150 + (i % 2) * 35, rotation: i % 2 ? 3 : -3, opacity: 0.35 },
          {
            y: 0,
            rotation: 0,
            opacity: 0.9,
            ease: "none",
            scrollTrigger: {
              trigger: ".gallery-showcase",
              start: "top 72%",
              end: "bottom 22%",
              scrub: 0.8,
            },
          }
        )
      );
      gsap.from(".manifesto-image", {
        clipPath: "inset(0 100% 0 0)",
        duration: 1.25,
        ease: "power3.inOut",
        scrollTrigger: { trigger: ".manifesto", start: "top 72%", once: true },
      });
      gsap.utils.toArray<HTMLElement>(".manifesto-image img, .newsletter-image img").forEach((img) =>
        gsap.fromTo(
          img,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: img.closest(".manifesto, .newsletter") || img,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        )
      );
      gsap.from(".contact-card", {
        y: 24,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: ".contact-main", start: "top 82%", once: true },
      });
      gsap.from(".contact-map-frame", {
        clipPath: "inset(0 0 0 100%)",
        duration: 1.05,
        ease: "power3.inOut",
        scrollTrigger: { trigger: ".contact-location", start: "top 78%", once: true },
      });
      gsap.from(".contact-map-link", {
        y: 12,
        opacity: 0,
        duration: 0.55,
        delay: 0.25,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: ".contact-map-frame", start: "top 82%", once: true },
      });
      gsap.from(".authority-profile", {
        y: 48,
        opacity: 0,
        rotateX: 5,
        duration: 0.85,
        stagger: 0.16,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: ".authority-showcase-grid", start: "top 82%", once: true },
      });
      gsap.from(".authority-avatar img", {
        scale: 1.18,
        opacity: 0,
        duration: 0.75,
        stagger: 0.16,
        delay: 0.18,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: ".authority-showcase-grid", start: "top 82%", once: true },
      });
      gsap.to(".orbit", { rotate: 360, duration: 32, repeat: -1, ease: "none" });
    },
    { scope: root }
  );

  const fallbackPortadaUrl = portadas[0]?.portada_imagen
    ? api.utils.buildImageUrl(portadas[0].portada_imagen)
    : undefined;

  return (
    <main ref={root} id="inicio">
      <CoverSection institution={institution} portadas={portadas} />
      <UpdatesEventsSection
        events={events}
        announcements={announcements}
        fallbackImage={fallbackPortadaUrl}
        loaded={loaded}
      />
      <GallerySection
        institution={institution}
        portadas={portadas}
        publicaciones={publicaciones}
        events={events}
        ubicaciones={ubicaciones}
      />
      <AreasSection careers={careers} institution={institution} stats={stats} />
      <FacultySection authorities={authorities} institution={institution} />
      <ManifestoSection
        institution={institution}
        portadas={portadas}
        ubicaciones={ubicaciones}
      />
      <AcademicSection
        institution={institution}
        ubicaciones={ubicaciones}
        links={links}
      />
      <SiteFooterSection
        institution={institution}
        links={links}
        careers={careers}
      />
    </main>
  );
}
