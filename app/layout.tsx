import type { Metadata } from "next";
import { preload } from "react-dom";
import { Noto_Serif_SC } from "next/font/google";
import PwaRegistrar from "@/components/PwaRegistrar";
import "./globals.css";

// Display serif for headings only; single bold weight halves CSS @font-face rules while keeping heading styling
const notoSerif = Noto_Serif_SC({
  weight: ["700"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-noto-serif",
});

export const metadata: Metadata = {
  title: "四季の旅 · Japan Tourism Map",
  description: "日本全域铁道与四季风物诗交互图鉴 - Interactive Japan Tourism & Railway Map",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  preload("/climate-zones.json", { as: "fetch", crossOrigin: "anonymous" });

  return (
    <html lang="zh-CN" className={`h-full antialiased ${notoSerif.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://api.mapbox.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.mapbox.com" />
        <link rel="dns-prefetch" href="https://seasons.kooexperience.com" />
      </head>
      <body className="h-full w-full m-0 p-0 overflow-hidden bg-paper text-ink">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
