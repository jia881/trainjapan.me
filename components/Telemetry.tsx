'use client';

import Script from 'next/script';
import { useEffect } from 'react';

/**
 * Optional, privacy-friendly telemetry. Everything is OFF unless the matching
 * NEXT_PUBLIC_* variable is set at build time (static export inlines them).
 *
 * - Umami page analytics: NEXT_PUBLIC_UMAMI_WEBSITE_ID (+ optional NEXT_PUBLIC_UMAMI_SRC,
 *   NEXT_PUBLIC_UMAMI_DOMAINS). Honors Do Not Track; only counts the listed domains.
 * - Sentry error reporting: NEXT_PUBLIC_SENTRY_DSN. Errors only (no tracing / replay / PII);
 *   the SDK chunk is fetched lazily and never downloaded when the DSN is empty.
 */
const UMAMI_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const UMAMI_SRC = process.env.NEXT_PUBLIC_UMAMI_SRC || 'https://cloud.umami.is/script.js';
const UMAMI_DOMAINS = process.env.NEXT_PUBLIC_UMAMI_DOMAINS || 'trainjapan.me';
const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

export default function Telemetry() {
  useEffect(() => {
    if (!SENTRY_DSN || process.env.NODE_ENV !== 'production') return;
    let cancelled = false;
    import('@sentry/browser')
      .then((Sentry) => {
        if (cancelled) return;
        Sentry.init({
          dsn: SENTRY_DSN,
          environment: window.location.hostname === 'trainjapan.me' ? 'production' : 'preview',
          // Sentry v11: opt out of every user-identifying data category
          dataCollection: {
            userInfo: false,
            cookies: false,
            httpHeaders: false,
            urlQueryParams: false,
            httpBodies: [],
          },
          tracesSampleRate: 0,
          sampleRate: 1,
          // Mapbox tile aborts and browser-extension noise are not actionable
          ignoreErrors: ['AbortError', 'ResizeObserver loop', 'Non-Error promise rejection captured'],
          denyUrls: [/^chrome-extension:\/\//, /^moz-extension:\/\//, /^safari-extension:\/\//],
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  if (!UMAMI_ID || process.env.NODE_ENV !== 'production') return null;
  return (
    <Script
      src={UMAMI_SRC}
      strategy="afterInteractive"
      data-website-id={UMAMI_ID}
      data-domains={UMAMI_DOMAINS}
      data-do-not-track="true"
    />
  );
}
