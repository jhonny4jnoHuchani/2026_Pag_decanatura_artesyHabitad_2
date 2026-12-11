# 2026_Pag_decanatura_artesyHabitad_2

Portal web institucional de la **Decanatura del Área de Ciencias y Artes del Hábitat** de la **Universidad Pública de El Alto (UPEA)** (`id_area: 6`, `institucion_id: 63`), diseñado para reflejar la identidad académica y artística del área (que agrupa las carreras de **Arquitectura** y **Artes Plásticas**) consumiendo en tiempo real los servicios oficiales de la API de la UPEA.

> **Nota de pruebas y despliegue:** Toda la arquitectura es 100% dinámica por ID de institución. Durante la fase de desarrollo y validación visual se probó con `NEXT_PUBLIC_INSTITUCION_ID=38` (Carrera de Psicología) debido a que cuenta con datos reales poblados en todos los endpoints. Para pasar a producción oficial de la Decanatura, basta con cambiar `NEXT_PUBLIC_INSTITUCION_ID=63` en las variables de entorno.

---

## Tecnologías y Versiones

| Tecnología | Versión | Uso principal |
| :--- | :--- | :--- |
| **Next.js** (App Router + Turbopack) | `16.5.1` (`^16.2.4`) | Framework full-stack SSR/SSG y Route Handlers |
| **React / React DOM** | `19.2.5` | Interfaz de usuario y portales |
| **TypeScript** | `5.7.3` | Tipado estricto en cliente, API y componentes |
| **Tailwind CSS** | `4.2.0` | Estilos utilitarios y diseño responsivo |
| **@google/model-viewer** | `^4.4.0` | Visualización interactiva de modelos 3D `.glb` (Blender) |
| **GSAP + @gsap/react** | `^3.14.2` / `^2.1.2` | Animaciones editoriales y transiciones |
| **Lenis** | `^1.3.11` | Scroll suave compatible con modales (`data-lenis-prevent`) |
| **isomorphic-dompurify** | `^3.19.0` | Sanitización de HTML remoto contra XSS |
| **Lucide React** | `^0.564.0` | Iconografía vectorial |
| **Radix UI** | `1.x` / `2.x` | Primitivas accesibles de interfaz |

---

## Arquitectura y Consumo de Endpoints (API UPEA)

El portal consume los microservicios oficiales de `https://apiadministrador.upea.bo/api/v2` a través de `lib/api.ts`:

| Endpoint UPEA | Datos consumidos | Dónde se reflejan |
| :--- | :--- | :--- |
| `/institucionesPrincipal/{id}` | Nombre, siglas, logo, misión, visión, objetivos, reseña, historia, dirección, teléfonos, correos, redes sociales, organigrama, mapa y `colorinstitucion` | Cabecera, Portada, Galería, Estructura/Propósito, Sobre Nosotros, Contacto, Footer y Motor de Colores |
| `/institucion/{id}/contenido` | `autoridad`, `portada`, `ubicacion` (coordenadas y horarios), `upea_videos` | Portada interactiva, Galería, Nuestras Autoridades, Contacto/Mapa y `/videos` |
| `/institucion/{id}/recursos` | `upea_publicaciones`, `linksExternoInterno` | Inicio, `/publicaciones`, `/enlaces`, Cabecera y Contacto |
| `/institucion/{id}/gacetaEventos` | `convocatorias` (convocatorias, comunicados, avisos), `upea_evento`, `cursos` (cursos y seminarios), `serviciosCarrera`, `ofertasAcademicas`, `upea_gaceta_universitaria` | Inicio (Comunicados y Eventos) y vistas `/convocatorias`, `/comunicados`, `/avisos`, `/eventos`, `/cursos`, `/seminarios`, `/servicios`, `/ofertas`, `/gacetas` |
| `/public/area/carreras?id_area=6` | Carreras pertenecientes al Área de Ciencias y Artes del Hábitat | Inicio, `/carreras` y `/carreras/[id]` |

### Proxy Interno de Seguridad
- **`/api/upea/[...path]`** (`app/api/upea/[...path]/route.ts`): En el navegador, todas las peticiones a la API pasan por este Route Handler del servidor con una **lista blanca estricta de rutas `GET`**. El servidor adjunta el `Authorization: Bearer` desde `process.env.API_TOKEN`, por lo que el token **nunca se expone en el navegador**.
- **`/api/documento`** (`app/api/documento/route.ts`): Proxy seguro para visualizar y descargar documentos PDF/organigramas con validación estricta de `https:` y lista blanca de hosts (`apiadministrador.upea.bo`, `archivosminio.upea.bo`) contra SSRF.

---

## Características Principales Implementadas

- **Motor Dinámico de 3 Colores Institucionales**: Lee `colorinstitucion` (`color_primario`, `color_secundario`, `color_terciario`) desde la API y genera automáticamente matices claros, suaves, bordes y superficies oscuras mediante `color-mix()` aplicados a cabecera, menú móvil, portada, tarjetas, contacto, modales y pie de página.
- **Portada Interactiva**:
  - Medallón protagónico con el logo oficial de la institución.
  - Fotos de portada provenientes de la API con caída automática una por una tipo **hoja de otoño** (vaivén pendular, inclinación 3D, aterrizaje separado sin apilamiento, arrastrables y clickeables).
  - Modelos 3D de Blender (`iglesia_barroca_master.glb` y `Caballete_Artistico_Pintura.glb`) que giran continuamente siguiendo el movimiento del mouse y permiten rotación manual.
- **Modal de Detalle Completo y Encuadre Inteligente**:
  - `ContentDetailModal`: muestra la información completa (HTML sanitizado o texto), metadatos estructurados (fechas, horarios, lugar, costos, modalidad, cupos, carga horaria), galería de imágenes, zoom a pantalla completa para afiches y acciones directas (documentos, llamadas, WhatsApp).
  - `SmartMediaFrame`: evita recortes en afiches verticales o cuadrados usando `object-contain` sobre fondo ambiental difuminado, con manejo seguro de imágenes faltantes.
- **Cursor Artístico de Pincel (`BrushCursor`)**: Cursor personalizado de pincel en escritorio que dibuja un rastro suave de pintura en el color primario dinámico de la unidad y se desactiva automáticamente en celulares, tablets y campos de texto.
- **Responsivo Completo**: Adaptado para celulares, tablets y escritorio en la portada, secciones del inicio, modales y páginas internas.

---

## Seguridad para Producción

- `API_TOKEN` almacenado exclusivamente en el servidor (sin prefijo `NEXT_PUBLIC_`).
- `.gitignore` configurado para excluir `.env`, `node_modules` y `.next`.
- Sanitización de todo HTML remoto mediante `isomorphic-dompurify` (`lib/sanitize.ts`).
- Cabeceras de seguridad configuradas en `next.config.mjs`: `Content-Security-Policy`, `Strict-Transport-Security` (HSTS en producción), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false` y `productionBrowserSourceMaps: false`.

---

## Configuración e Instalación

### 1. Variables de entorno (`.env`)

Crea un archivo `.env` en la raíz del proyecto:

```env
NEXT_PUBLIC_API_BASE_URL=https://apiadministrador.upea.bo
NEXT_PUBLIC_API_V2=https://apiadministrador.upea.bo/api/v2

# Token privado SOLO DE SERVIDOR (nunca usar prefijo NEXT_PUBLIC_)
API_TOKEN=tu_token_aqui

# 63 = Decanatura Área de Ciencias y Artes del Hábitat (producción)
# 38 = Carrera de Psicología (pruebas con datos poblados)
NEXT_PUBLIC_INSTITUCION_ID=63
```

### 2. Comandos

```bash
# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm run dev

# Verificar tipos TypeScript
npm run typecheck

# Compilar para producción
npm run build

# Iniciar servidor de producción
npm run start
```
