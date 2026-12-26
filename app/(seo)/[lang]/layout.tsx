import type { Metadata } from 'next';
import { Noto_Serif_SC } from 'next/font/google';
import Telemetry from '@/components/Telemetry';
import {
  resolveSeoLang,
  SEO_LANG_META,
  SEO_LANGS,
  SITE_URL,
} from '@/lib/seo/config';
import '../../globals.css';

const notoSerif = Noto_Serif_SC({
  weight: ['700'],
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-noto-serif',
});

export function generateStaticParams() {
  return SEO_LANGS.map((lang) => ({ lang }));
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export default async function SeoLangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = resolveSeoLang(rawLang);
  const meta = SEO_LANG_META[lang];

  return (
    <html
      lang={meta.htmlLang}
      className={`antialiased ${notoSerif.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh m-0 p-0 bg-paper text-ink">
        <Telemetry />
        {children}
      </body>
    </html>
  );
}
