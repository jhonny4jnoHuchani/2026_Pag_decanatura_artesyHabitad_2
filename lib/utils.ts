import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Elimina etiquetas HTML y decodifica entidades frecuentes para resúmenes en texto plano.
 */
export function cleanPlainText(value?: string | null): string {
  if (!value) return ''
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Valida que un número telefónico proveniente de la API sea real (descarta 0 y INT32_MAX).
 */
export function isValidPhone(value?: number | string | null): boolean {
  if (value === null || value === undefined) return false
  const digits = String(value).replace(/\D/g, '')
  if (!digits || digits === '0' || digits === '2147483647') return false
  return digits.length >= 7 && digits.length <= 15
}

/**
 * Valida que una ruta de documento sea realmente un archivo o URL válida (descarta "s/n", "-", etc.).
 */
export function isValidDocumentUrl(value?: string | null): boolean {
  if (!value) return false
  const trimmed = value.trim()
  if (!trimmed) return false
  if (/^(s\/n|sn|n\/a|na|ninguno|ninguna|none|null|undefined|-+|\.+)$/i.test(trimmed)) {
    return false
  }
  return (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('/storage') ||
    /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|png|jpe?g|webp)(\?.*)?$/i.test(trimmed)
  )
}

/**
 * Extrae y valida que una URL de mapa pueda incrustarse de forma segura en un iframe de Google Maps.
 * Si no es incrustable (por ejemplo un enlace corto maps.app.goo.gl), intenta construir el embed
 * usando las coordenadas de ubicación si fueron provistas.
 */
export function extractSafeGoogleMapSrc(
  value?: string | null,
  coords?: { lat?: string | number | null; lng?: string | number | null } | null
): string | null {
  if (value) {
    let url = value.trim()

    // Si la API retorna el tag completo <iframe src="..." />
    const iframeMatch = url.match(/src=["']([^"']+)["']/i)
    if (iframeMatch) {
      url = iframeMatch[1]
    }

    try {
      const parsed = new URL(url)
      const validEmbedHostnames = ['www.google.com', 'maps.google.com', 'google.com']
      const isEmbedPath =
        parsed.pathname.includes('/maps/embed') ||
        parsed.searchParams.get('output') === 'embed'
      if (parsed.protocol === 'https:' && validEmbedHostnames.includes(parsed.hostname) && isEmbedPath) {
        return url
      }
    } catch {
      // Continuar al fallback por coordenadas
    }
  }

  if (coords?.lat !== undefined && coords?.lat !== null && coords?.lng !== undefined && coords?.lng !== null) {
    const lat = Number(String(coords.lat).trim())
    const lng = Number(String(coords.lng).trim())
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&t=&z=16&ie=UTF8&iwloc=&output=embed`
    }
  }

  return null
}

/**
 * Obtiene la mejor URL externa para abrir en Google Maps (soporta enlaces cortos maps.app.goo.gl,
 * coordenadas o búsqueda por dirección).
 */
export function resolveGoogleMapsExternalUrl(
  value?: string | null,
  coords?: { lat?: string | number | null; lng?: string | number | null } | null,
  address?: string | null
): string {
  if (value) {
    let url = value.trim()
    const iframeMatch = url.match(/src=["']([^"']+)["']/i)
    if (iframeMatch) {
      url = iframeMatch[1]
    }
    try {
      const parsed = new URL(url)
      const allowedHosts = ['www.google.com', 'maps.google.com', 'google.com', 'maps.app.goo.gl', 'goo.gl']
      if (parsed.protocol === 'https:' && allowedHosts.includes(parsed.hostname)) {
        return url
      }
    } catch {
      // Continuar a coordenadas/dirección
    }
  }

  if (coords?.lat !== undefined && coords?.lat !== null && coords?.lng !== undefined && coords?.lng !== null) {
    const lat = Number(String(coords.lat).trim())
    const lng = Number(String(coords.lng).trim())
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`
    }
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || 'Universidad Pública de El Alto')}`
}

export function isValidGoogleMapUrl(url?: string | null): boolean {
  return extractSafeGoogleMapSrc(url) !== null
}
