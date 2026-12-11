import { ArrowUpRight, BookOpenCheck, Compass, Network, Target } from "lucide-react";
import { api, type CarreraEnriquecida, type DescripcionInstitucion } from "@/lib/api";
import { cleanPlainText, isValidDocumentUrl } from "@/lib/utils";

export interface HomeStats {
  convocatorias: number;
  eventos: number;
  cursosYOfertas: number;
  publicacionesYServicios: number;
}

export function AreasSection({
  careers,
  institution,
  stats,
}: {
  careers: CarreraEnriquecida[];
  institution: DescripcionInstitucion;
  stats: HomeStats;
}) {
  const institutionName = institution.institucion_nombre || "Área de Ciencias y Artes del Hábitat";
  const hasOrganigrama = isValidDocumentUrl(institution.institucion_organigrama);
  const organigramaHref = hasOrganigrama
    ? `/documento?url=${encodeURIComponent(api.utils.buildImageUrl(institution.institucion_organigrama))}`
    : "/nosotros";

  const pillars = [
    {
      number: "01",
      label: "MISIÓN",
      eyebrow: "Propósito Fundamental",
      title: "Misión Institucional",
      description:
        cleanPlainText(institution.institucion_mision) ||
        "Formación integral de excelencia académica, científica y humanística al servicio de la sociedad.",
      code: "A-01",
      status: "Vigente y Aprobada",
      Icon: Target,
      href: undefined as string | undefined,
    },
    {
      number: "02",
      label: "VISIÓN",
      eyebrow: "Horizonte y Liderazgo",
      title: "Visión de Futuro",
      description:
        cleanPlainText(institution.institucion_vision) ||
        "Proyección institucional referente a nivel nacional e internacional con identidad cultural y compromiso social.",
      code: "B-02",
      status: "Horizonte Institucional",
      Icon: Compass,
      href: undefined as string | undefined,
    },
    {
      number: "03",
      label: "OBJETIVOS",
      eyebrow: "Perfil de Formación",
      title: "Objetivos Institucionales",
      description:
        cleanPlainText(institution.institucion_objetivos) ||
        "Consolidar políticas académicas, de investigación e interacción social fomentando el pensamiento crítico y la ética profesional.",
      code: "C-03",
      status: "Formación & Competencias",
      Icon: BookOpenCheck,
      href: undefined as string | undefined,
    },
    {
      number: "04",
      label: "ORGANIZACIÓN",
      eyebrow: "Estructura de Gobierno",
      title: "Organigrama Institucional",
      description: `Estructura jerárquica, dirección académica, comisiones y unidades operativas oficiales de ${institutionName} — Universidad Pública de El Alto.`,
      code: "D-04",
      status: hasOrganigrama ? "Ver documento oficial" : "Consultar estructura oficial",
      Icon: Network,
      href: organigramaHref,
    },
  ];

  const indicators = [
    {
      value: String(stats.convocatorias),
      title: "Convocatorias y Avisos",
      detail: "Publicados en el portal oficial",
      href: "/convocatorias",
    },
    {
      value: String(stats.eventos),
      title: "Eventos Académicos",
      detail: "Actividades y agenda institucional",
      href: "/eventos",
    },
    {
      value: String(stats.cursosYOfertas),
      title: "Cursos y Ofertas",
      detail: "Seminarios y formación continua",
      href: "/cursos",
    },
    {
      value: String(stats.publicacionesYServicios),
      title: "Publicaciones y Servicios",
      detail: "Recursos y atención a la comunidad",
      href: "/publicaciones",
    },
  ];

  return (
    <section className="purpose-section" id="areas" aria-labelledby="purpose-title">
      <style>{`
        .purpose-section{position:relative;overflow:hidden;padding:clamp(64px,8vw,108px) max(5vw,22px);background:var(--brand-surface-paper);color:#292a2d}
        .purpose-section:before{position:absolute;top:0;left:5vw;width:1px;height:100%;background:#51483c12;content:""}
        .purpose-shell{position:relative;width:min(1160px,100%);margin:0 auto}
        .purpose-heading{display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,.65fr);align-items:end;gap:22px;margin-bottom:30px}
        .purpose-kicker{display:flex;align-items:center;gap:9px;margin:0 0 13px;color:var(--brand-secondary);font:600 9px var(--mono);letter-spacing:.15em;text-transform:uppercase}
        .purpose-kicker:before{width:22px;height:1px;background:var(--brand-primary);content:""}
        .purpose-heading h2{max-width:700px;margin:0;font:600 clamp(34px,4.6vw,57px)/.98 var(--architect);letter-spacing:-.035em}
        .purpose-heading h2 em{color:var(--brand-primary);font-style:normal}
        .purpose-heading>p:last-child{max-width:390px;margin:0 0 3px;color:#68635d;font-size:13px;line-height:1.65}
        .purpose-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
        .purpose-card{position:relative;display:flex;min-width:0;min-height:265px;flex-direction:column;justify-content:space-between;overflow:hidden;padding:22px 24px 18px;border:1px solid #51483c24;border-radius:12px;background:linear-gradient(145deg,#fffefa,#faf7f0);box-shadow:0 5px 18px #33251a08;transition:transform .24s,border-color .24s,box-shadow .24s}
        .purpose-card:before{position:absolute;inset:0 auto 0 0;width:3px;background:linear-gradient(180deg,var(--brand-primary),var(--brand-secondary));content:"";transform:scaleY(.35);transform-origin:top;transition:transform .24s}
        .purpose-card:hover{transform:translateY(-3px);border-color:var(--brand-primary);box-shadow:0 14px 30px #33251a12}
        .purpose-card:hover:before{transform:scaleY(1)}
        .purpose-card-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:19px}
        .purpose-card-icon{display:grid;width:42px;height:42px;place-items:center;border:1px solid var(--brand-primary-border);border-radius:11px;background:var(--brand-primary-soft);color:var(--brand-secondary)}
        .purpose-piece{color:var(--brand-secondary);font:700 9px var(--mono);letter-spacing:.11em}
        .purpose-card-eyebrow{margin:0 0 6px;color:#857c72;font-size:9px;font-weight:700;letter-spacing:.11em;text-transform:uppercase}
        .purpose-card h3{margin:0 0 10px;font:600 clamp(21px,2vw,26px)/1.12 var(--architect);letter-spacing:-.015em}
        .purpose-card-description{max-width:560px;margin:0;color:#5c5a57;font-size:12px;line-height:1.75}
        .purpose-card-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:18px;padding-top:12px;border-top:1px solid #51483c1c}
        .purpose-gear{flex:0 0 auto;color:#82776b;font:9px var(--mono);letter-spacing:.08em}
        .purpose-status{color:var(--brand-secondary);font-size:10px;font-weight:600;text-align:right}
        .purpose-card-link{display:inline-flex;align-items:center;gap:5px;color:var(--brand-secondary);text-decoration:none}
        .purpose-card-link:hover{text-decoration:underline;text-underline-offset:3px}
        .purpose-card-link:focus-visible{outline:2px solid var(--brand-primary);outline-offset:3px;border-radius:2px}
        .purpose-indicators{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:19px}
        .purpose-indicator{display:block;min-width:0;padding:18px 17px;border:1px solid var(--brand-primary-border);border-radius:10px;background:#fffdf9;color:inherit;text-decoration:none;transition:transform .2s,border-color .2s}
        .purpose-indicator:hover{transform:translateY(-2px);border-color:var(--brand-primary)}
        .purpose-indicator strong{display:block;color:var(--brand-primary);font:700 clamp(25px,2.8vw,35px)/1 var(--architect);letter-spacing:-.025em}
        .purpose-indicator h4{margin:8px 0 3px;font-size:10px;font-weight:700;line-height:1.35}
        .purpose-indicator p{margin:0;color:#77716a;font-size:9px;line-height:1.5}
        @media(max-width:760px){.purpose-section{padding:62px 5vw}.purpose-heading{grid-template-columns:1fr;gap:10px;margin-bottom:24px}.purpose-heading h2{max-width:600px}.purpose-heading>p:last-child{max-width:550px}.purpose-card{min-height:250px;padding:20px}.purpose-indicators{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:520px){.purpose-section{padding:52px 18px}.purpose-heading{margin-bottom:20px}.purpose-kicker{font-size:8px;letter-spacing:.11em}.purpose-heading h2{font-size:clamp(32px,9vw,43px)}.purpose-heading>p:last-child{font-size:12px}.purpose-grid{grid-template-columns:1fr;gap:10px}.purpose-card{min-height:0;padding:19px 18px 15px}.purpose-card-top{margin-bottom:15px}.purpose-card h3{font-size:23px}.purpose-card-description{font-size:12px}.purpose-card-footer{margin-top:15px}.purpose-indicators{gap:8px;margin-top:12px}.purpose-indicator{padding:14px 12px}.purpose-indicator strong{font-size:28px}}
        @media(prefers-reduced-motion:reduce){.purpose-card,.purpose-card:before,.purpose-indicator{transition:none}}
      `}</style>
      <div className="purpose-shell">
        <header className="purpose-heading reveal">
          <div>
            <p className="purpose-kicker">{institutionName} · UPEA</p>
            <h2 id="purpose-title">
              Estructura, Propósito y <em>Excelencia Académica</em>
            </h2>
          </div>
          <p>
            Los cuatro pilares fundamentales que articulan la gestión académica e institucional de{" "}
            {institutionName} en la Universidad Pública de El Alto.
          </p>
        </header>

        <div className="purpose-grid">
          {pillars.map(({ number, label, eyebrow, title, description, code, status, Icon, href }) => (
            <article className="purpose-card reveal" key={number}>
              <div>
                <div className="purpose-card-top">
                  <span className="purpose-card-icon">
                    <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="purpose-piece">
                    PIEZA {number} // {label}
                  </span>
                </div>
                <p className="purpose-card-eyebrow">{eyebrow}</p>
                <h3>{title}</h3>
                <p className="purpose-card-description">{description}</p>
              </div>
              <div className="purpose-card-footer">
                <span className="purpose-gear">ENGRANAJE {code}</span>
                {href ? (
                  <a className="purpose-status purpose-card-link" href={href}>
                    {status}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="purpose-status">{status}</span>
                )}
              </div>
            </article>
          ))}
        </div>

        {careers.length > 0 && (
          <nav
            aria-label="Carreras del área"
            className="home-careers"
            style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 22 }}
          >
            {careers.map((career) => (
              <a
                key={career.institucion_id}
                href={`/carreras/${career.institucion_id}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 14px",
                  border: "1px solid #51483c24",
                  borderRadius: 8,
                  color: "inherit",
                  textDecoration: "none",
                }}
              >
                {career.logoUrl && (
                  <img
                    src={career.logoUrl}
                    alt=""
                    width={36}
                    height={36}
                    style={{ objectFit: "contain" }}
                  />
                )}
                <span>
                  <strong>{career.nombre_simple || career.carrera}</strong>
                  <br />
                  <small>{career.tipo_gestion}</small>
                </span>
                <ArrowUpRight size={15} />
              </a>
            ))}
          </nav>
        )}

        <div className="purpose-indicators" aria-label="Resumen de actividad institucional">
          {indicators.map(({ value, title, detail, href }) => (
            <a className="purpose-indicator" key={title} href={href}>
              <strong>{value}</strong>
              <h4>{title}</h4>
              <p>{detail}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
