import Link from "next/link";
import { ArrowLeft, FileWarning } from "lucide-react";

const allowedHosts = new Set(["apiadministrador.upea.bo", "archivosminio.upea.bo"]);

function unavailable() {
  return (
    <main className="mx-auto min-h-[65vh] w-full max-w-5xl px-6 py-14 sm:px-10 sm:py-20">
      <section className="rounded-[26px] border border-[#ded5c9] bg-[#fbf9f4] p-7 shadow-[0_20px_60px_#342b2112] sm:p-12">
        <p className="font-mono text-xs uppercase tracking-[.2em] text-[#a34b38]">Documento no disponible</p>
        <div className="mt-6 flex items-start gap-4 sm:gap-6">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#a34b3812] text-[#a34b38] sm:h-14 sm:w-14"><FileWarning aria-hidden="true" /></span>
          <div>
            <h1 className="font-[var(--architect)] text-3xl tracking-tight text-[#302b27] sm:text-5xl">No pudimos encontrar este archivo.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#766d64] sm:text-base">El documento no está disponible en el servidor institucional en este momento. Puedes volver e intentar con otro contenido o comunicarte con la Decanatura.</p>
            <Link href="/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#a34b38] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#833b2d]"><ArrowLeft size={16} aria-hidden="true" /> Volver al portal</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default async function DocumentoPage({ searchParams }: { searchParams: Promise<{ url?: string }> }) {
  const { url: rawUrl } = await searchParams;
  if (!rawUrl) return unavailable();

  let url: URL;
  try {
    url = new URL(rawUrl, "https://apiadministrador.upea.bo");
  } catch {
    return unavailable();
  }
  if (url.protocol !== "https:" || !allowedHosts.has(url.hostname)) return unavailable();

  try {
    let response = await fetch(url, { method: "HEAD", cache: "no-store", redirect: "follow" });
    if (response.status === 405 || response.status === 501) {
      response = await fetch(url, { headers: { Range: "bytes=0-0" }, cache: "no-store", redirect: "follow" });
    }
    if (!response.ok || !allowedHosts.has(new URL(response.url || url).hostname)) return unavailable();
  } catch {
    return unavailable();
  }

  return (
    <main className="mx-auto min-h-[75vh] w-full max-w-7xl px-4 py-8 sm:px-8">
      <div className="mb-5 flex items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#8f402f] hover:underline"><ArrowLeft size={16} /> Volver al portal</Link>
        <a href={url.toString()} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#8f402f] hover:underline">Abrir documento</a>
      </div>
      <iframe src={`/api/documento?url=${encodeURIComponent(url.toString())}`} title="Documento institucional" className="h-[78vh] min-h-[480px] w-full rounded-2xl border border-[#ded5c9] bg-white" />
    </main>
  );
}
