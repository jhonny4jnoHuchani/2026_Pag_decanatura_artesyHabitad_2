"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/footer";
import { UniversityHeader } from "@/components/home/sections/UniversityHeader";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isCustomCover = pathname === "/";

  return (
    <>
      <UniversityHeader isHome={isCustomCover} />
      <div className={isCustomCover ? "home-page-shell" : "editorial-interior"}>{children}</div>
      {!isCustomCover && <Footer />}
    </>
  );
}
