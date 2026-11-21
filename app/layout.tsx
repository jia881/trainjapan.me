import type { Metadata } from "next";
import { Noto_Serif_SC } from "next/font/google";
import PwaRegistrar from "@/components/PwaRegistrar";
import "./globals.css";

// Display serif for headings only; CJK glyphs load per unicode-range slice on demand
const notoSerif = Noto_Serif_SC({
  weight: ["600", "700"],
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
  return (
    <html lang="zh-CN" className={`h-full antialiased ${notoSerif.variable}`} suppressHydrationWarning>
      <body className="h-full w-full m-0 p-0 overflow-hidden bg-paper text-ink">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
