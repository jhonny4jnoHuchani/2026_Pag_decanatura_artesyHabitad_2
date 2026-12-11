"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Facebook, Globe, Menu, Twitter, X, Youtube } from "lucide-react";
import { api, type DescripcionInstitucion, type LinkExterno } from "@/lib/api";

type NavChild = { label: string; href: string };
type NavItem = { label: string; href?: string; children?: NavChild[] };

const navLinks: NavItem[] = [
  { label: "Inicio", href: "/" },
  {
    label: "Sobre Nosotros",
    children: [
      { label: "Nosotros", href: "/nosotros" },
      { label: "Carreras del Área", href: "/carreras" },
    ],
  },
  {
    label: "Convocatorias",
    children: [
      { label: "Convocatorias", href: "/convocatorias" },
      { label: "Comunicados", href: "/comunicados" },
      { label: "Avisos", href: "/avisos" },
      { label: "Cursos", href: "/cursos" },
      { label: "Seminarios", href: "/seminarios" },
      { label: "Ofertas Académicas", href: "/ofertas" },
    ],
  },
  { label: "Publicaciones", href: "/publicaciones" },
  { label: "Eventos", href: "/eventos" },
  {
    label: "Más",
    children: [
      { label: "Servicios", href: "/servicios" },
      { label: "Gacetas", href: "/gacetas" },
      { label: "Videos", href: "/videos" },
      { label: "Enlaces", href: "/enlaces" },
      { label: "Contacto", href: "/contacto" },
    ],
  },
];

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M19.6 7.2a6.8 6.8 0 0 1-4.2-1.5v8.1a6.1 6.1 0 1 1-5.3-6.05v3.3a2.8 2.8 0 1 0 2 2.68V2h3.3c.2 2 1.7 3.6 4.2 3.9v1.3Z" />
    </svg>
  );
}

type SocialItem = {
  label: string;
  key: string;
  href: string;
  Icon: ComponentType;
};

function buildHeaderSocials(
  institution: DescripcionInstitucion | null,
  externalLinks: LinkExterno[]
): SocialItem[] {
  const result: SocialItem[] = [];
  const seenHosts = new Set<string>();
  const seenUrls = new Set<string>();

  const addCandidate = (rawUrl?: string | null, fallbackLabel?: string) => {
    const clean = (rawUrl || "").trim();
    if (!clean || clean === "#" || !/^https?:\/\//i.test(clean)) return;
    const norm = clean.toLowerCase();
    if (seenUrls.has(norm)) return;

    let key = "web";
    let label = fallbackLabel || "Enlace";
    let Icon: ComponentType = Globe;

    if (norm.includes("facebook.com") || norm.includes("fb.com")) {
      key = "facebook";
      label = "Facebook";
      Icon = Facebook;
    } else if (norm.includes("youtube.com") || norm.includes("youtu.be")) {
      key = "youtube";
      label = "YouTube";
      Icon = Youtube;
    } else if (norm.includes("tiktok.com")) {
      key = "tiktok";
      label = "TikTok";
      Icon = TikTokIcon;
    } else if (norm.includes("twitter.com") || norm.includes("x.com")) {
      key = "twitter";
      label = "X / Twitter";
      Icon = Twitter;
    } else {
      return;
    }

    if (seenHosts.has(key)) return;
    seenHosts.add(key);
    seenUrls.add(norm);
    result.push({ label, key, href: clean, Icon });
  };

  if (institution) {
    addCandidate(institution.institucion_facebook, "Facebook");
    addCandidate(institution.institucion_youtube, "YouTube");
    addCandidate(institution.institucion_twitter, "Twitter");
  }

  for (const link of externalLinks) {
    addCandidate(link.url_link, link.nombre);
  }

  return result;
}

function SocialLinks({ socials, mobile = false }: { socials: SocialItem[]; mobile?: boolean }) {
  if (socials.length === 0) return null;
  return (
    <div className={`university-socials${mobile ? " menu-socials" : ""}`} aria-label="Redes sociales">
      {socials.map(({ label, key, href, Icon }) => (
        <a
          key={`${key}-${href}`}
          data-social={key}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          title={label}
        >
          <Icon />
        </a>
      ))}
    </div>
  );
}

export function UniversityHeader({ isHome = false }: { isHome?: boolean }) {
  const pathname = usePathname() || "/";
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [institution, setInstitution] = useState<DescripcionInstitucion | null>(null);
  const [externalLinks, setExternalLinks] = useState<LinkExterno[]>([]);
  const dropdownTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isPathActive = (href?: string) => {
    if (!mounted || !href) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isGroupActive = (children?: NavChild[]) =>
    mounted && Boolean(children?.some((child) => isPathActive(child.href)));

  useEffect(() => {
    let mounted = true;
    Promise.all([api.institution.getCurrentPrincipal(), api.resources.getLinks()])
      .then(([instData, linksData]) => {
        if (!mounted) return;
        setInstitution(instData);
        setExternalLinks(linksData);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const openDropdown = (label: string) => {
    if (dropdownTimer.current) clearTimeout(dropdownTimer.current);
    setActiveDropdown(label);
  };
  const delayDropdownClose = () => {
    if (dropdownTimer.current) clearTimeout(dropdownTimer.current);
    dropdownTimer.current = setTimeout(() => setActiveDropdown(null), 350);
  };
  const closeMenu = () => {
    if (dropdownTimer.current) clearTimeout(dropdownTimer.current);
    setMenuOpen(false);
    setActiveDropdown(null);
  };

  const brandName = institution?.institucion_nombre?.trim() || "Área de Ciencias y Artes del Hábitat";
  const socials = buildHeaderSocials(institution, externalLinks);

  return (
    <>
      <header className={`university-header${isHome ? " is-home-header" : ""}`}>
        <div className="university-header-inner">
          <div className="university-main-row">
            <Link className="faculty-brand" href="/" aria-label={`UPEA, ${brandName}, inicio`}>
              <span className="faculty-brand-wordmark">UPEA</span>
              <span className="faculty-brand-divider" aria-hidden="true" />
              <span className="faculty-brand-copy">
                <strong>{brandName}</strong>
              </span>
            </Link>
            <nav className="faculty-nav" aria-label="Navegación principal">
              {navLinks.map((item) =>
                item.children ? (
                  <div
                    className="faculty-nav-group"
                    key={item.label}
                    onMouseEnter={() => openDropdown(item.label)}
                    onMouseLeave={delayDropdownClose}
                    onFocus={() => openDropdown(item.label)}
                  >
                    <button
                      className={`faculty-nav-trigger${activeDropdown === item.label ? " is-open" : ""}${isGroupActive(item.children) ? " is-active" : ""}`}
                      type="button"
                      aria-expanded={activeDropdown === item.label}
                      onClick={() =>
                        setActiveDropdown(activeDropdown === item.label ? null : item.label)
                      }
                    >
                      {item.label}
                    </button>
                    {activeDropdown === item.label && (
                      <div className="faculty-dropdown-panel">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={isPathActive(child.href) ? "is-active-child" : ""}
                            onClick={closeMenu}
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href || "/"}
                    className={isPathActive(item.href) ? "faculty-nav-current" : ""}
                    onClick={closeMenu}
                  >
                    {item.label}
                  </Link>
                )
              )}
            </nav>
            <div className="university-header-actions">
              <SocialLinks socials={socials} />
              <a className="university-login" href="https://servicioadministrador.upea.bo/sign-in">
                Ingresar
              </a>
              <button
                className="university-menu-button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-controls="university-navigation"
                aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              >
                {menuOpen ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </div>
      </header>
      <nav
        id="university-navigation"
        className={`menu-overlay${menuOpen ? " is-open" : ""}`}
        aria-label="Navegación principal"
        aria-hidden={!menuOpen}
      >
        <div className="menu-inner">
          <button className="unified-menu-close" onClick={closeMenu} aria-label="Cerrar menú">
            <X />
          </button>
          <p className="eyebrow">{brandName.toUpperCase()} | UPEA</p>
          <div className="menu-nav-list">
            {navLinks.map((item, index) =>
              item.children ? (
                <section className="menu-nav-group" key={item.label}>
                  <button
                    className="menu-nav-group-button"
                    type="button"
                    aria-expanded={activeDropdown === item.label}
                    onClick={() =>
                      setActiveDropdown(activeDropdown === item.label ? null : item.label)
                    }
                  >
                    {item.label}
                  </button>
                  {activeDropdown === item.label && (
                    <div className="menu-nav-children">
                      {item.children.map((child) => (
                        <Link
                          href={child.href}
                          key={child.href}
                          className={isPathActive(child.href) ? "is-active-child" : ""}
                          onClick={closeMenu}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              ) : (
                <Link
                  onClick={closeMenu}
                  href={item.href || "/"}
                  key={item.href}
                  className={isPathActive(item.href) ? "is-active-mobile" : ""}
                >
                  {item.label}
                  <sup>{String(index + 1).padStart(2, "0")}</sup>
                </Link>
              )
            )}
            <a href="https://servicioadministrador.upea.bo/sign-in" onClick={closeMenu}>
              Ingresar<sup>→</sup>
            </a>
          </div>
          <SocialLinks socials={socials} mobile />
          <div className="menu-bottom">
            El Alto, Bolivia <span>UPEA</span>
          </div>
        </div>
      </nav>
    </>
  );
}
