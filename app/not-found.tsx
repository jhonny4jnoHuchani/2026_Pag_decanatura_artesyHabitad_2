import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[65vh] w-full max-w-5xl items-center px-6 py-20 sm:px-10">
      <section className="w-full rounded-[28px] border border-[#ded5c9] bg-[#fbf9f4] px-7 py-12 shadow-[0_20px_60px_#342b2112] sm:px-14 sm:py-16">
        <p className="mb-5 font-mono text-xs uppercase tracking-[.22em] text-[#a34b38]">Error 404 · Página no encontrada</p>
        <div className="flex items-start gap-5 sm:gap-7">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#a34b3812] text-[#a34b38] sm:h-14 sm:w-14">
            <SearchX aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-[var(--architect)] text-4xl leading-none tracking-tight text-[#302b27] sm:text-6xl">No encontramos esta página.</h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-[#766d64] sm:text-base">Puede que la dirección haya cambiado o que el contenido ya no esté disponible. Vuelve al inicio para seguir explorando el portal.</p>
            <Link href="/" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#a34b38] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#833b2d]">
              <ArrowLeft size={16} aria-hidden="true" /> Volver al inicio
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
