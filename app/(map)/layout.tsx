import type { Metadata } from "next";
import { preload } from "react-dom";
import { Noto_Serif_SC } from "next/font/google";
import PwaRegistrar from "@/components/PwaRegistrar";
import Telemetry from "@/components/Telemetry";
import SeoLink from "@/components/seo/SeoLink";
import "../globals.css";

// Display serif for headings only; single bold weight halves CSS @font-face rules while keeping heading styling
const notoSerif = Noto_Serif_SC({
  weight: ["700"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-noto-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://trainjapan.me"),
  title: "四季の旅 · Japan Tourism Map",
  description: "日本全域铁道与四季风物交互图鉴 — 整合新干线/特急路网、JMA 实况气象、樱花红叶前线、双站寻路与 JR Pass 回本测算。Interactive Japan Railway, Live Season & JR Pass Map.",
  alternates: {
    canonical: "/",
    languages: {
      "zh-CN": "/zh/",
      "zh-TW": "/zh-tw/",
      ja: "/ja/",
      ko: "/ko/",
      en: "/en/",
      "x-default": "/",
    },
  },
  openGraph: {
    type: "website",
    url: "https://trainjapan.me/",
    siteName: "四季の旅 · TrainJapan.me",
    title: "四季の旅 · Japan Rail & Season Map",
    description: "Interactive Japan railway, live JMA weather/sakura & JR Pass calculator map — 日本全域铁道与四季风物交互图鉴",
    images: [
      {
        url: "/og-preview.jpg",
        width: 1200,
        height: 630,
        alt: "四季の旅 · Japan Rail & Season Interactive Map (TrainJapan.me)",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "四季の旅 · Japan Rail & Season Map",
    description: "Interactive Japan railway, live JMA weather/sakura & JR Pass calculator map — 日本全域铁道与四季风物交互图鉴",
    images: ["/og-preview.jpg"],
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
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
      <body className="h-full w-full m-0 p-0 overflow-hidden select-none bg-paper text-ink">
        <PwaRegistrar />
        <Telemetry />
        {children}
        <nav aria-label="Rail & Season Directory" className="sr-only">
          <SeoLink href="/zh/">日本铁道与四季风物全站目录（简体中文）</SeoLink>
          <SeoLink href="/zh-tw/">日本鐵道與四季風物全站目錄（繁體中文）</SeoLink>
          <SeoLink href="/ja/">日本鉄道・四季ガイド一覧（日本語）</SeoLink>
          <SeoLink href="/ko/">일본 철도 &amp; 사계절 가이드 목록 (한국어)</SeoLink>
          <SeoLink href="/en/">Japan Rail &amp; Season Directory (English)</SeoLink>
        </nav>
      </body>
    </html>
  );
}
