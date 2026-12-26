import SeoLink from '@/components/seo/SeoLink';
import {
  buildSeoPath,
  SEO_LANG_META,
  SEO_LANGS,
  type SeoLang,
} from '@/lib/seo/config';
import type { BreadcrumbItem } from '@/lib/seo/jsonLd';

interface SeoShellProps {
  lang: SeoLang;
  subpath: string;
  mapHref: string;
  breadcrumbs: BreadcrumbItem[];
  jsonLd: Record<string, unknown>[];
  children: React.ReactNode;
}

export default function SeoShell({
  lang,
  subpath,
  mapHref,
  breadcrumbs,
  jsonLd,
  children,
}: SeoShellProps) {
  const meta = SEO_LANG_META[lang];

  return (
    <div className="min-h-dvh bg-paper text-ink select-text">
      {jsonLd.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      <header className="sticky top-0 z-30 border-b border-line bg-paper/92 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SeoLink
              href="/"
              className="flex items-center gap-2.5 shrink-0 hover:opacity-90 transition-opacity"
            >
              <span
                aria-hidden="true"
                className="hanko-seal w-8 h-8 flex items-center justify-center font-serif text-[16px] font-bold leading-none"
              >
                旅
              </span>
              <span className="font-serif text-[16px] font-bold tracking-wide text-ink">
                {meta.brandTitle}
              </span>
            </SeoLink>
            <span className="hidden md:inline text-line-strong">/</span>
            <SeoLink
              href={buildSeoPath(lang)}
              className="hidden md:inline text-[13px] text-muted hover:text-ink transition-colors truncate"
            >
              {meta.backToDirectory}
            </SeoLink>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <nav
              aria-label="Language"
              className="inline-flex items-center rounded-full border border-line bg-wash p-0.5 text-[12px]"
            >
              {SEO_LANGS.map((code) => {
                const active = code === lang;
                return (
                  <SeoLink
                    key={code}
                    href={buildSeoPath(code, subpath)}
                    hrefLang={SEO_LANG_META[code].hreflang}
                    className={`px-2.5 py-1 rounded-full transition-colors ${
                      active
                        ? 'bg-ink text-paper font-semibold'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {code === 'zh' ? '简' : code === 'ja' ? '日' : 'EN'}
                  </SeoLink>
                );
              })}
            </nav>

            <SeoLink
              href={mapHref}
              className="inline-flex items-center h-9 px-3.5 rounded-full bg-clay hover:bg-clay-deep text-white text-[12.5px] font-medium transition-colors whitespace-nowrap"
            >
              {meta.openMapCta}
            </SeoLink>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        {breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted mb-5"
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <span key={crumb.path} className="inline-flex items-center gap-1.5">
                  {idx > 0 && <span aria-hidden="true">/</span>}
                  {isLast ? (
                    <span className="text-ink-2 font-medium">{crumb.name}</span>
                  ) : (
                    <SeoLink href={crumb.path} className="hover:text-clay transition-colors">
                      {crumb.name}
                    </SeoLink>
                  )}
                </span>
              );
            })}
          </nav>
        )}

        {children}
      </main>

      <footer className="border-t border-line bg-wash/60 mt-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-muted">
          <div>
            <div className="font-serif font-bold text-ink">{meta.siteName}</div>
            <p className="mt-0.5 text-[12px]">{meta.brandSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <SeoLink href="/" className="hover:text-clay transition-colors">
              {meta.homeLabel}
            </SeoLink>
            <SeoLink href={buildSeoPath(lang)} className="hover:text-clay transition-colors">
              {meta.backToDirectory}
            </SeoLink>
            {SEO_LANGS.map((code) => (
              <SeoLink
                key={code}
                href={buildSeoPath(code, subpath)}
                hrefLang={SEO_LANG_META[code].hreflang}
                className="hover:text-clay transition-colors"
              >
                {SEO_LANG_META[code].label}
              </SeoLink>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
