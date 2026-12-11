export type HomeEvent = {
  id?: number;
  title: string;
  type: string;
  date: string;
  sortDate?: string;
  publishedAt?: string;
  venue: string;
  hour?: string;
  description?: string;
  rawDescription?: string;
  price: string;
  tag: string;
  img: string;
  gallery?: string[];
  tone: string;
};

export const fallbackEvents: HomeEvent[] = [
  { title: "Vivienda y territorio", type: "ARQUITECTURA", date: "01 | TALLER DE PROYECTO", venue: "El Alto, Bolivia", price: "01", tag: "HABITAR", img: "/images/portada.png", tone: "clay" },
  { title: "Materia en movimiento", type: "ARTES VISUALES", date: "02 | LABORATORIO DE CREACI\u00D3N", venue: "Taller de artes", price: "02", tag: "MATERIA", img: "/images/numero2.jpg", tone: "ochre" },
  { title: "Ciudad, memoria y paisaje", type: "URBANISMO", date: "03 | INVESTIGACI\u00D3N", venue: "Territorio andino", price: "03", tag: "CIUDAD", img: "/images/primerimagen.jpg", tone: "indigo" },
  { title: "Forma, luz y percepci\u00F3n", type: "DISE\u00D1O", date: "04 | TALLER DE FORMA", venue: "Laboratorio de dise\u00F1o", price: "04", tag: "FORMA", img: "/images/numero3.jpg", tone: "green" },
  { title: "Patrimonio vivo", type: "PATRIMONIO", date: "05 | PROYECTO ACAD\u00C9MICO", venue: "Centro hist\u00F3rico", price: "05", tag: "MEMORIA", img: "/images/arqui2.jpeg", tone: "violet" },
];

export const homeAreas = [["CAMPO", "Arquitectura", "A"], ["CAMPO", "Artes visuales", "V"], ["CAMPO", "Dise\u00F1o", "D"], ["CAMPO", "Urbanismo", "U"], ["CAMPO", "Patrimonio", "P"], ["CAMPO", "Paisaje", "L"], ["CAMPO", "Investigaci\u00F3n", "I"], ["CAMPO", "Cultura", "C"]] as const;

export const homeStories = [
  { n: "01", title: "Una ciudad que tambi\u00E9n se aprende caminando", desc: "Miradas, mapas y proyectos para comprender las formas de habitar El Alto.", img: "/images/primerimagen.jpg", time: "TERRITORIO" },
  { n: "02", title: "El taller como espacio de experimentaci\u00F3n", desc: "Procesos colectivos que conectan dibujo, material, t\u00E9cnica y pensamiento.", img: "/images/numero5.png", time: "PROCESOS" },
  { n: "03", title: "Patrimonio, memoria y futuro", desc: "Nuevas preguntas sobre la arquitectura y las historias que conserva.", img: "/images/numero4.jpeg", time: "INVESTIGACI\u00D3N" },
];

export const galleryFrames = [...fallbackEvents.map(({ img, title }) => ({ img, alt: title })), ...homeStories.map(({ img, title }) => ({ img, alt: title }))];
