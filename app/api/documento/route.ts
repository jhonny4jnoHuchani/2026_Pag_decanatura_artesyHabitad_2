const allowedHosts = new Set(["apiadministrador.upea.bo", "archivosminio.upea.bo"]);

function messagePage(status: number) {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Documento no disponible</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f3f0e8;color:#302b27;font-family:Arial,sans-serif}.card{width:min(720px,100%);padding:clamp(28px,6vw,56px);border:1px solid #ded5c9;border-radius:26px;background:#fbf9f4;box-shadow:0 20px 60px #342b2112}.tag{color:#a34b38;font:12px monospace;letter-spacing:.18em;text-transform:uppercase}.icon{display:grid;place-items:center;width:52px;height:52px;margin:24px 0;border-radius:50%;background:#a34b3812;color:#a34b38;font-size:26px}h1{margin:0;font-size:clamp(30px,6vw,48px);letter-spacing:-.04em}p{max-width:560px;color:#766d64;font-size:15px;line-height:1.8}</style></head><body><main class="card"><div class="tag">${status === 404 ? "Error 404" : "Documento no disponible"}</div><div class="icon" aria-hidden="true">!</div><h1>No pudimos encontrar este archivo.</h1><p>El documento no está disponible en el servidor institucional en este momento. Vuelve al portal para consultar otros contenidos o comunícate con la Decanatura.</p></main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const rawUrl = new URL(request.url).searchParams.get("url");
  if (!rawUrl) return messagePage(404);

  let target: URL;
  try {
    target = new URL(rawUrl, "https://apiadministrador.upea.bo");
  } catch {
    return messagePage(404);
  }
  if (target.protocol !== "https:" || !allowedHosts.has(target.hostname)) return messagePage(404);

  try {
    for (let redirects = 0; redirects <= 4; redirects += 1) {
      const upstream = await fetch(target, { cache: "no-store", redirect: "manual" });
      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get("location");
        if (!location || redirects === 4) return messagePage(502);
        target = new URL(location, target);
        if (target.protocol !== "https:" || !allowedHosts.has(target.hostname)) return messagePage(502);
        continue;
      }
      if (!upstream.ok || !upstream.body) return messagePage(upstream.status === 404 ? 404 : 502);

      const contentType = upstream.headers.get("content-type") || "application/pdf";
      return new Response(upstream.body, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": "inline",
          "Cache-Control": "private, max-age=300",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  } catch {
    return messagePage(502);
  }
  return messagePage(502);
}
