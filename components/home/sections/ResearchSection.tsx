import { ArrowUpRight } from "lucide-react";
import { homeStories } from "../data";

export function ResearchSection() {
  return <section className="stories-section section" id="investigacion"><div className="section-head reveal"><div><p className="eyebrow">07 | CUADERNO DE CAMPO</p><h2>Ideas que<br /><em>abren caminos.</em></h2></div><a className="under-link" href="/publicaciones">Ver publicaciones <ArrowUpRight size={16} /></a></div><div className="stories-grid">{homeStories.map(story => <article className="story-card reveal" key={story.n}><a href="/publicaciones"><div className="story-img"><img src={story.img} alt="" loading="lazy" /><span>{story.n}</span></div><div className="story-meta"><span>{story.time}</span><span>CUADERNO</span></div><h3>{story.title}</h3><p>{story.desc}</p><span className="read-link">Leer más <ArrowUpRight size={15} /></span></a></article>)}</div></section>;
}
