"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { api, type Convocatoria } from "@/lib/api";

export function CommunicationsSection() {
  const [items, setItems] = useState<Convocatoria[]>([]);
  useEffect(() => {
    let active = true;
    api.events.getAll().then(({ convocatorias }) => { if (active) setItems(convocatorias.slice(0, 3)); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return <section className="section home-communications" id="comunicados"><div className="section-head reveal"><div><p className="eyebrow">08 | AVISOS DEL ÁREA</p><h2>Comunicados<br /><em>y convocatorias.</em></h2></div><a className="under-link" href="/comunicados">Ver todos <ArrowUpRight size={16} /></a></div>
    {items.length ? <div className="home-communication-list">{items.map(item => <a className="home-communication-card" href="/comunicados" key={item.idconvocatorias}><span>{item.tipo_conv_comun?.tipo_conv_comun_titulo || "Comunicado"}</span><h3>{item.con_titulo}</h3><p>{item.con_descripcion}</p><small>{item.con_fecha_inicio}</small><ArrowUpRight size={18} /></a>)}</div> : <p className="section-sub">Consulta los comunicados, avisos y convocatorias vigentes del área.</p>}
  </section>;
}
