import type { MetadataRoute } from 'next';
import { PORTAL_PAGES } from '@/data/brand-portal';
import { SITE_URL } from '@/lib/v3/seo';
import { CASE_SLUGS } from '@/components/v3/CasePage';

type Entry = MetadataRoute.Sitemap[number];

/**
 * Last meaningful content change, bumped by hand with the content. It used to
 * be `new Date()`, which stamped every URL as changed on every deploy; Google
 * only honours lastmod when it is consistently accurate.
 */
const CONTENT_UPDATED = '2026-10-08';
/** Pages the 10 Nov 2026 clarity and SEO pass changed. */
const CLARITY_PASS = '2026-11-10';

/** A page that exists in English and Arabic, listed once per language with hreflang alternates. */
function bilingual(enPath: string, priority: number, changeFrequency: Entry['changeFrequency'], lastModified: string): Entry[] {
  const arPath = enPath === '/' ? '/ar' : `/ar${enPath}`;
  const en = `${SITE_URL}${enPath === '/' ? '' : enPath}`;
  const languages = { en, ar: `${SITE_URL}${arPath}`, 'x-default': en };
  return [
    { url: languages.en, lastModified, changeFrequency, priority, alternates: { languages } },
    { url: languages.ar, lastModified, changeFrequency, priority, alternates: { languages } },
  ];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = CONTENT_UPDATED;
  return [
    ...bilingual('/', 1.0, 'weekly', CLARITY_PASS),
    ...bilingual('/book', 0.9, 'monthly', CLARITY_PASS),
    ...bilingual('/audit', 0.8, 'monthly', CLARITY_PASS),
    ...CASE_SLUGS.flatMap((slug) => bilingual(`/work/${slug}`, 0.7, 'monthly', CLARITY_PASS)),
    ...['/privacy', '/terms', '/cookies'].map((p) => ({ url: `${SITE_URL}${p}`, lastModified, changeFrequency: 'yearly' as const, priority: 0.2 })),
    /*
     * Brand portal, served at /brand and at brand.itqanstudio.com. Only its root is
     * listed: the subpages are reference material, not search landing pages.
     */
    ...PORTAL_PAGES.filter((p) => p.href === '/brand').map((p) => ({
      url: `${SITE_URL}${p.href}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.4,
    })),
  ];
}
