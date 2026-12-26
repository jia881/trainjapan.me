import type { AnchorHTMLAttributes } from 'react';

/**
 * Native anchor for static-export SEO pages. Avoids Next.js 16 trailingSlash
 * segment-prefetch 404s on static hosts (GitHub Pages) and ensures clean full-page
 * transitions across distinct `<html lang>` root layouts.
 */
export default function SeoLink({
  href,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}
