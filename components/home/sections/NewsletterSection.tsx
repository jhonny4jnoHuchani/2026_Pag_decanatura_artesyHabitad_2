"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return <section className="newsletter" id="suscripcion"><div className="newsletter-orbit orbit" /><div className="newsletter-copy"><p className="eyebrow">CONVOCATORIAS Y ACTIVIDADES</p><h2>En la<br /><em>facultad.</em></h2><p>Recibe información sobre exposiciones, actividades académicas, convocatorias y proyectos de Arquitectura y Artes.</p><form onSubmit={event => { event.preventDefault(); if (email.includes("@")) setSent(true); }}><input aria-label="Correo electrónico" placeholder="Tu correo electrónico" value={email} onChange={event => setEmail(event.target.value)} type="email" required /><button type="submit" aria-label="Enviar"><ArrowUpRight /></button></form><small>{sent ? "GRACIAS. REGISTRO RECIBIDO." : "INFORMACIÓN DEL DECANATO"}</small></div><div className="newsletter-image"><img src="/images/numero2.jpg" alt="Trabajo artístico en taller" loading="lazy" /></div></section>;
}
