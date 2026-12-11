import type { RefObject } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { HomeEvent } from "../data";

export function EventsSection({ events, railRef }: { events: HomeEvent[]; railRef: RefObject<HTMLDivElement | null> }) {
  const move = (direction: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const step = rail.querySelector<HTMLElement>(".event-card")?.getBoundingClientRect().width || rail.clientWidth * .6;
    rail.scrollBy({ left: direction * (step + 17), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section className="section events-section" id="proyectos">
      <div className="section-head reveal">
        <div><p className="eyebrow">02 | ACTIVIDAD UNIVERSITARIA</p><h2>Aprender<br /><em>haciendo.</em></h2><p className="section-sub">Talleres, eventos e investigaciones del área.</p></div>
        <div className="slider-controls"><button aria-label="Eventos anteriores" onClick={() => move(-1)}><ArrowLeft /></button><button aria-label="Eventos siguientes" onClick={() => move(1)}><ArrowRight /></button></div>
      </div>
      <div className="events-grid" ref={railRef}>
        {events.map((event, index) => <article className={`event-card ${index === 1 ? "card-offset" : ""}`} key={`${event.title}-${index}`}>
          <a href="/eventos"><div className="event-image"><img src={event.img} alt={event.title} loading="lazy" /><span className="event-arrow"><ArrowUpRight /></span><span className="event-type">{event.type}</span></div>
            <div className="event-meta"><span>{event.date}</span><span>{String(index + 1).padStart(2, "0")}</span></div><h3>{event.title}</h3><p>{event.venue}</p>
          </a>
        </article>)}
      </div>
      <div className="events-foot"><span>CREAR · PENSAR · TRANSFORMAR</span><a href="/eventos" className="under-link">Ver todos los eventos <ArrowUpRight size={16} /></a></div>
    </section>
  );
}
