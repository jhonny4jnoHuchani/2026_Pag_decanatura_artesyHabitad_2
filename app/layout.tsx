import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import DynamicFavicon from "@/components/dynamic-favicon";
import ServerStatusBanner from "@/components/server-status-banner";
import { ThemeBrandProvider } from "@/components/theme-brand-provider";
import { AppChrome } from "@/components/AppChrome";
import { SmoothScroll } from "@/components/SmoothScroll";
import { BrushCursor } from "@/components/brush-cursor";
import "./globals.css";
import "./contact.css";
import "./footer.css";
import "./updates.css";

export const metadata: Metadata = {
  title: "Área de Ciencias y Artes del Hábitat | UPEA",
  description: "Portal de la Decanatura del Área de Ciencias y Artes del Hábitat de la Universidad Pública de El Alto.",
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href={"https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Condensed:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&display=swap"}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ThemeBrandProvider>
          <SmoothScroll />
          <BrushCursor />
          <DynamicFavicon />
          <ServerStatusBanner />
          <AppChrome>{children}</AppChrome>
          {process.env.NODE_ENV === "production" && <Analytics />}
        </ThemeBrandProvider>
      </body>
    </html>
  );
}
