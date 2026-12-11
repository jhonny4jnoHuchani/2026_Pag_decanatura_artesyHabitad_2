"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  api,
  type DescripcionInstitucion,
  type Portada,
  type Publicacion,
  type Ubicacion,
} from "@/lib/api";
import { cleanPlainText } from "@/lib/utils";
import type { HomeEvent } from "../data";

interface GalleryFrame {
  img: string;
  alt: string;
}

export function GallerySection({
  institution,
  portadas,
  publicaciones,
  events,
  ubicaciones,
}: {
  institution: DescripcionInstitucion;
  portadas: Portada[];
  publicaciones: Publicacion[];
  events: HomeEvent[];
  ubicaciones: Ubicacion[];
}) {
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  const seen = new Set<string>();
  const apiFrames: GalleryFrame[] = [];

  const pushFrame = (rawUrl?: string | null, alt?: string | null) => {
    if (!rawUrl || !api.utils.isDirectRemoteUrl(rawUrl)) return;
    const url = api.utils.buildImageUrl(rawUrl);
    if (!url || seen.has(url) || brokenUrls[url]) return;
    seen.add(url);
    apiFrames.push({ img: url, alt: alt || institution.institucion_nombre || "Galería institucional" });
  };

  portadas.forEach((p, idx) =>
    pushFrame(p.portada_imagen, p.portada_titulo || `Portada ${idx + 1}`)
  );
  publicaciones.forEach((pub) => pushFrame(pub.publicaciones_imagen, pub.publicaciones_titulo));
  ubicaciones.forEach((u) => pushFrame(u.ubicacion_imagen, u.ubicacion_titulo));
  events.forEach((ev) => pushFrame(ev.img, ev.title));

  const mainFrame = apiFrames[0] || {
    img: "/images/portada.png",
    alt: institution.institucion_nombre || "Imagen institucional",
  };

  // Construye hasta 8 marcos flotantes usando exclusivamente imágenes reales de la API
  const floatingFrames: GalleryFrame[] =
    apiFrames.length > 0
      ? Array.from({ length: Math.min(8, Math.max(apiFrames.length, 4)) }, (_, idx) => {
          return apiFrames[idx % apiFrames.length];
        })
      : [];

  const missionText = cleanPlainText(institution.institucion_mision);
  const shortMission =
    missionText.length > 260 ? `${missionText.slice(0, 257).trimEnd()}...` : missionText;

  return (
    <section
      className="gallery-showcase"
      id="area"
      aria-label={institution.institucion_nombre || "Misión Institucional"}
    >
      {floatingFrames.map((art, index) => (
        <figure className={`gallery-art gallery-art-${index + 1}`} key={`${art.img}-${index}`}>
          <img
            src={art.img}
            alt={art.alt}
            loading="lazy"
            onError={() => setBrokenUrls((prev) => ({ ...prev, [art.img]: true }))}
          />
        </figure>
      ))}
      <div className="gallery-center">
        <div className="tonight-feature gallery-main-wrap">
          <div className="feature-image gallery-main-frame">
            <img
              className="gallery-main-bg"
              src={mainFrame.img}
              alt=""
              aria-hidden="true"
            />
            <img
              className="gallery-main-fg"
              src={mainFrame.img}
              alt={mainFrame.alt}
              onError={() => setBrokenUrls((prev) => ({ ...prev, [mainFrame.img]: true }))}
            />
          </div>
        </div>
        <div className="gallery-statement">
          <p className="eyebrow">MISIÓN INSTITUCIONAL · {institution.institucion_nombre}</p>
          <p>
            {shortMission ||
              "Formación académica, científica, humanística y artística comprometida con la sociedad."}
          </p>
          <a href="/nosotros">
            Conoce nuestra institución <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}
