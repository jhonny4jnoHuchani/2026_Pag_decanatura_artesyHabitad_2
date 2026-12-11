import { NextResponse } from 'next/server';

const API_V2 = (
  process.env.API_V2 ||
  process.env.NEXT_PUBLIC_API_V2 ||
  'https://apiadministrador.upea.bo/api/v2'
).replace(/\/+$/, '');

// Lista blanca estricta de rutas de solo lectura permitidas hacia la API UPEA
const ALLOWED_PATH_PATTERNS = [
  /^institucionesPrincipal\/\d+$/,
  /^institucion\/\d+\/(contenido|recursos|gacetaEventos)$/,
  /^public\/area\/carreras$/,
];

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const joinedPath = (path || []).join('/');

  if (
    !joinedPath ||
    joinedPath.includes('..') ||
    !ALLOWED_PATH_PATTERNS.some((re) => re.test(joinedPath))
  ) {
    return NextResponse.json({ error: 'Ruta no permitida' }, { status: 403 });
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(`${API_V2}/${joinedPath}`);

  // Reenviar únicamente parámetros de consulta seguros (ej. id_area)
  const idArea = incomingUrl.searchParams.get('id_area');
  if (idArea && /^\d+$/.test(idArea)) {
    upstreamUrl.searchParams.set('id_area', idArea);
  }

  // El token vive exclusivamente en el servidor (soporta API_TOKEN y fallback de transición)
  const serverToken = (process.env.API_TOKEN || process.env.NEXT_PUBLIC_API_TOKEN || '').trim();
  const origin =
    request.headers.get('origin') ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    incomingUrl.origin ||
    'http://localhost:3000';
  const referer = request.headers.get('referer') || `${origin.replace(/\/+$/, '')}/`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Origin: origin,
    Referer: referer,
  };
  if (serverToken) {
    headers.Authorization = `Bearer ${serverToken}`;
  }

  try {
    const upstream = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Error del servidor institucional (${upstream.status})` },
        {
          status: upstream.status >= 500 ? 502 : upstream.status,
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }

    const data = await upstream.json();
    return NextResponse.json(data, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=60, stale-while-revalidate=120',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'No se pudo conectar con el servidor institucional' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

