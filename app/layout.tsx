import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import "./temas.css";
import { TemaSync } from "@/components/tema/tema-sync";
import { SCRIPT_TEMA, TEMA_PADRAO } from "@/lib/temas";
import { Toaster } from "@/components/ui/sonner";
import { PwaRegister } from "@/components/pwa/pwa-register";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

// Fontes dos temas (licença OFL em app/fonts/LICENSE.txt). Sem preload: o
// navegador só baixa as do tema em uso.
const belleza = localFont({ src: "./fonts/belleza.woff2", weight: "400", variable: "--font-belleza", preload: false });
const figtree = localFont({ src: "./fonts/figtree.woff2", weight: "300 900", variable: "--font-figtree", preload: false });
const gabarito = localFont({ src: "./fonts/gabarito.woff2", weight: "400 900", variable: "--font-gabarito", preload: false });
const albert = localFont({ src: "./fonts/albert-sans.woff2", weight: "100 900", variable: "--font-albert", preload: false });
const instrument = localFont({
  src: "./fonts/instrument-sans.woff2",
  weight: "400 700",
  variable: "--font-instrument",
  preload: false,
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});
const fontes = [inter, belleza, figtree, gabarito, albert, instrument].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "Studio Manager",
  description: "Agenda e gestão para profissionais autônomos",
  applicationName: "Studio Manager",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Studio Manager",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`dark ${fontes}`} data-tema={TEMA_PADRAO} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        <link rel="manifest" href="/manifest.json" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Studio Manager" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
      </head>
      <body className="font-sans antialiased">
        {children}
        <TemaSync />
        <PwaRegister />
        <Toaster />
      </body>
    </html>
  );
}
