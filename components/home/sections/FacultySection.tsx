"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Facebook, Phone, Twitter } from "lucide-react";
import { api, type Autoridad, type DescripcionInstitucion } from "@/lib/api";

interface AuthorityRole {
  id: string;
  name: string;
  initials: string;
  image: string | null;
  role: string;
  facebook: string | null;
  twitter: string | null;
  phone: string | null;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(LIC\.|DR\.|DRA\.|ING\.|ARQ\.|M\.?SC\.?|UNIV\.|PH\.?D\.?)\s*/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "AU";
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function FacultySection({
  authorities,
  institution,
}: {
  authorities: Autoridad[];
  institution: DescripcionInstitucion;
}) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [selectedAuthority, setSelectedAuthority] = useState<AuthorityRole | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement>(null);

  const roles: AuthorityRole[] = authorities
    .filter((item) => item.nombre_autoridad && item.nombre_autoridad.trim().length > 0)
    .map((item, index) => {
      const name = item.nombre_autoridad!.trim();
      const imageUrl = item.foto_autoridad ? api.utils.buildImageUrl(item.foto_autoridad) : null;
      return {
        id: String(item.id_autoridad || index),
        name,
        initials: getInitials(name),
        image: imageUrl,
        role: (item.cargo_autoridad || "Autoridad Institucional").trim(),
        facebook: item.facebook_autoridad?.trim() || null,
        twitter: item.twiter_autoridad?.trim() || null,
        phone: item.celular_autoridad?.trim() || null,
      };
    });

  useEffect(() => {
    if (!selectedAuthority) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedAuthority(null);
      if (event.key === "Tab") {
        const focusable = document
          .querySelector<HTMLElement>(".authority-modal")
          ?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      triggerRef.current?.focus();
    };
  }, [selectedAuthority]);

  if (roles.length === 0) return null;

  const institutionName = institution.institucion_nombre || "Universidad Pública de El Alto";

  return (
    <section id="docentes" aria-labelledby="authority-showcase-title" className="authority-showcase">
      <div className="authority-showcase-shell">
        <header className="authority-showcase-heading reveal">
          <h2 id="authority-showcase-title">
            NUESTRAS
            <br />
            <em>Autoridades</em>
          </h2>
          <span className="authority-showcase-rule" aria-hidden="true" />
          <p>
            Dirección institucional y representación académica de {institutionName}, comprometida
            con la excelencia pedagógica, la investigación formativa y la proyección universitaria.
          </p>
        </header>

        <div className="authority-showcase-grid">
          {roles.map((role) => {
            const showPhoto = role.image && !brokenImages[role.image];
            return (
              <article
                className="authority-profile"
                key={role.id}
                role="button"
                tabIndex={0}
                aria-haspopup="dialog"
                aria-label={`Ver perfil de ${role.name}, ${role.role}`}
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  setSelectedAuthority(role);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    triggerRef.current = event.currentTarget;
                    setSelectedAuthority(role);
                  }
                }}
              >
                <span className="authority-avatar">
                  {showPhoto ? (
                    <img
                      src={role.image!}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [role.image!]: true }))
                      }
                    />
                  ) : (
                    <span>{role.initials}</span>
                  )}
                </span>
                <div className="authority-profile-copy">
                  <h3>{role.name}</h3>
                  <p>{role.role}</p>
                  <span className="authority-role-title">{institutionName}</span>
                  <span className="authority-university">Universidad Pública de El Alto</span>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {selectedAuthority &&
        createPortal(
          <div
            className="authority-modal-backdrop"
            role="presentation"
            data-lenis-prevent
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedAuthority(null);
            }}
          >
            <div
              className="authority-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="authority-modal-name"
            >
              <button
                ref={closeButtonRef}
                className="authority-modal-close"
                type="button"
                aria-label="Cerrar perfil"
                onClick={() => setSelectedAuthority(null)}
              >
                ×
              </button>
              <div className="authority-modal-image">
                {selectedAuthority.image && !brokenImages[selectedAuthority.image] ? (
                  <img
                    src={selectedAuthority.image}
                    alt={`Retrato de ${selectedAuthority.name}`}
                    onError={() =>
                      setBrokenImages((prev) => ({
                        ...prev,
                        [selectedAuthority.image!]: true,
                      }))
                    }
                  />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      display: "grid",
                      placeItems: "center",
                      fontSize: "4rem",
                      fontWeight: 700,
                      color: "#982f26",
                    }}
                  >
                    {selectedAuthority.initials}
                  </div>
                )}
              </div>
              <div className="authority-modal-copy">
                <p className="authority-modal-kicker">AUTORIDAD INSTITUCIONAL</p>
                <h3 id="authority-modal-name">{selectedAuthority.name}</h3>
                <p className="authority-modal-descriptor">{selectedAuthority.role}</p>
                <h4>{institutionName}</h4>
                <span>Universidad Pública de El Alto</span>

                {(selectedAuthority.facebook ||
                  selectedAuthority.twitter ||
                  selectedAuthority.phone) && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 10,
                      marginTop: 22,
                    }}
                  >
                    {selectedAuthority.phone && (
                      <a
                        href={`tel:${selectedAuthority.phone}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "7px 12px",
                          borderRadius: 999,
                          border: "1px solid #a64b4140",
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        <Phone size={14} /> {selectedAuthority.phone}
                      </a>
                    )}
                    {selectedAuthority.facebook && (
                      <a
                        href={selectedAuthority.facebook}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "7px 12px",
                          borderRadius: 999,
                          border: "1px solid #a64b4140",
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        <Facebook size={14} /> Facebook
                      </a>
                    )}
                    {selectedAuthority.twitter && (
                      <a
                        href={selectedAuthority.twitter}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "7px 12px",
                          borderRadius: 999,
                          border: "1px solid #a64b4140",
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        <Twitter size={14} /> Red social
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
