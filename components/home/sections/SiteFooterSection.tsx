import { ExternalLink, Facebook, Instagram, Twitter, Youtube } from "lucide-react";
import type { CarreraEnriquecida, DescripcionInstitucion, LinkExterno } from "@/lib/api";

const footerGroups = [
  {
    title: "Institución",
    links: [
      ["Identidad", "#areas"],
      ["Nosotros", "/nosotros"],
      ["Carreras", "/carreras"],
      ["Autoridades", "#docentes"],
    ],
  },
  {
    title: "Vida universitaria",
    links: [
      ["Eventos", "/eventos"],
      ["Comunicados", "/comunicados"],
      ["Convocatorias", "/convocatorias"],
      ["Avisos", "/avisos"],
    ],
  },
  {
    title: "Recursos",
    links: [
      ["Publicaciones", "/publicaciones"],
      ["Cursos y Seminarios", "/cursos"],
      ["Servicios", "/servicios"],
      ["Contacto", "#contacto"],
    ],
  },
] as const;

export function SiteFooterSection({
  institution,
  links,
  careers = [],
}: {
  institution: DescripcionInstitucion;
  links: LinkExterno[];
  careers?: CarreraEnriquecida[];
}) {
  const institutionName =
    institution.institucion_nombre?.trim() || "Área de Ciencias y Artes del Hábitat";

  const seenSocial = new Set<string>();
  const socials: Array<{ name: string; href: string; Icon: typeof Facebook }> = [];

  const pushSocial = (name: string, href?: string | null, Icon: typeof Facebook = Facebook) => {
    const clean = (href || "").trim();
    if (!clean || clean === "#" || seenSocial.has(clean.toLowerCase())) return;
    seenSocial.add(clean.toLowerCase());
    socials.push({ name, href: clean, Icon });
  };

  pushSocial("Facebook", institution.institucion_facebook, Facebook);
  pushSocial("YouTube", institution.institucion_youtube, Youtube);
  if (
    institution.institucion_twitter &&
    !/facebook\.com/i.test(institution.institucion_twitter)
  ) {
    pushSocial("X / Twitter", institution.institucion_twitter, Twitter);
  }
  const instagramLink = links.find((link) => /instagram/i.test(link.nombre) || /instagram\.com/i.test(link.url_link));
  if (instagramLink) {
    pushSocial("Instagram", instagramLink.url_link, Instagram);
  }

  const portalLinks = links.filter(
    (link) =>
      link.url_link &&
      !/facebook\.com|instagram\.com|youtube\.com/i.test(link.url_link)
  );

  const subtitle =
    careers.length > 0
      ? careers.map((c) => c.nombre_simple || c.carrera).join(" · ")
      : institution.institucion_iniciales || "Universidad Pública de El Alto";

  return (
    <footer className="footer institutional-footer">
      <div className="footer-shell">
        <div className="footer-content">
          <div className="footer-brand-block">
            <a className="footer-wordmark" href="#inicio" aria-label="Universidad Pública de El Alto, inicio">
              <strong>UPEA</strong>
              <span>
                Universidad Pública
                <br />
                de El Alto
              </span>
            </a>
            <h2>{institutionName}</h2>
            <p>{subtitle}</p>
          </div>

          <div className="footer-navigation">
            {footerGroups.map((group) => (
              <nav className="footer-link-group" aria-label={group.title} key={group.title}>
                <h3>{group.title}</h3>
                {group.links.map(([label, href]) => (
                  <a href={href} key={label}>
                    {label}
                  </a>
                ))}
              </nav>
            ))}
          </div>

          <div className="footer-social-block">
            <h3>Redes y Portales</h3>
            <div className="footer-socials">
              {socials.map(({ name, href, Icon }) => (
                <a
                  key={`${name}-${href}`}
                  href={href}
                  aria-label={name}
                  title={name}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{name}</span>
                </a>
              ))}
              {portalLinks.slice(0, 3).map((link) => (
                <a
                  key={link.id_link}
                  href={link.url_link}
                  aria-label={link.nombre}
                  title={link.nombre}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={16} strokeWidth={1.8} />
                  <span>{link.nombre}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="footer-base">
          <span>© {new Date().getFullYear()} Universidad Pública de El Alto</span>
          <span>{institutionName} · El Alto, Bolivia</span>
          <a href="#inicio">Volver al inicio ↑</a>
        </div>
      </div>
    </footer>
  );
}
