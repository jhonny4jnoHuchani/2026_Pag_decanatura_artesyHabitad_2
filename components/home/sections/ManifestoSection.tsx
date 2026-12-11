"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { api, type DescripcionInstitucion, type Portada, type Ubicacion } from "@/lib/api";
import { cleanPlainText } from "@/lib/utils";

export function ManifestoSection({
  institution,
  portadas,
  ubicaciones,
}: {
  institution: DescripcionInstitucion;
  portadas: Portada[];
  ubicaciones: Ubicacion[];
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const candidateImage =
    portadas[1]?.portada_imagen ||
    ubicaciones[0]?.ubicacion_imagen ||
    portadas[0]?.portada_imagen ||
    null;

  const imageSrc =
    !imgFailed && candidateImage
      ? api.utils.buildImageUrl(candidateImage)
      : "/images/arquitectura.jpeg";

  const fullText = cleanPlainText(
    institution.institucion_historia ||
      institution.institucion_sobre_ins ||
      institution.institucion_objetivos
  );

  const previewText =
    fullText.length > 520 ? `${fullText.slice(0, 517).trimEnd()}...` : fullText;

  return (
    <section className="manifesto" id="historia">
      <div className="manifesto-image">
        <img
          src={imageSrc}
          alt={institution.institucion_nombre || "Identidad institucional"}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </div>
      <div className="manifesto-copy reveal">
        <h2>
          Sobre la
          <br /> <em>Institución</em>
        </h2>
        <p>{previewText}</p>
        <a className="button button-light" href="/nosotros">
          Ver reseña completa <ArrowUpRight size={15} />
        </a>
      </div>
    </section>
  );
}
