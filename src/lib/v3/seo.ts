import type { Metadata, Viewport } from 'next';
import type { Lang, SiteDict } from '@/content/v3/types';
import { breadcrumbLd } from '@/lib/seo';

export const SITE_URL = 'https://itqanstudio.com';
export const STUDIO_EMAIL = 'ibrahim@itqanstudio.com';
export const OG_IMAGE: Record<Lang, string> = { en: '/v3/og-en.png', ar: '/v3/og-ar.png' };

/**
 * Pages that exist in English only: legal text, the client feedback and support
 * forms, the thank-you page and the lead-magnet pages. The language switch sends
 * Arabic readers to /ar instead of a 404.
 */
const EN_ONLY = new Set(['/privacy', '/terms', '/cookies', '/feedback', '/support', '/thank-you']);
const EN_ONLY_PREFIXES = ['/magnet/'];

function isEnglishOnly(path: string): boolean {
  return EN_ONLY.has(path) || EN_ONLY_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/** The same page in the other language. Paths are site-relative, without a hash. */
export function counterpartPath(path: string, from: Lang): string {
  const clean = path.split(/[?#]/)[0] || '/';
  if (from === 'en') {
    if (isEnglishOnly(clean)) return '/ar';
    return clean === '/' ? '/ar' : `/ar${clean}`;
  }
  const rest = clean.replace(/^\/ar(?=\/|$)/, '');
  return rest === '' ? '/' : rest;
}

/** Canonical plus hreflang alternates for a page that exists in both languages. */
export function bilingualAlternates(enPath: string, lang: Lang): Metadata['alternates'] {
  const arPath = counterpartPath(enPath, 'en');
  return {
    canonical: lang === 'en' ? enPath : arPath,
    languages: { en: enPath, ar: arPath, 'x-default': enPath },
  };
}

interface PageMetaInput {
  lang: Lang;
  title: string;
  description: string;
  /** English path of the page; the Arabic one is derived. */
  enPath: string;
  bilingual?: boolean;
  /** Use the title as is, without the " · Itqan" template. */
  absoluteTitle?: boolean;
  /** og:type; case studies are articles. */
  ogType?: 'website' | 'article';
  /** Site-relative share image; defaults to the shared card for the language. */
  image?: string;
}

/** The suffix baseMetadata's title template adds, so og:title reads like the tab. */
const TITLE_SUFFIX: Record<Lang, string> = { en: ' · Itqan', ar: ' · إتقان' };
const SITE_NAME: Record<Lang, string> = { en: 'Itqan', ar: 'إتقان' };

export function pageMeta({ lang, title, description, enPath, bilingual = true, absoluteTitle = false, ogType = 'website', image: customImage }: PageMetaInput): Metadata {
  const path = lang === 'en' ? enPath : counterpartPath(enPath, 'en');
  const image = customImage ?? OG_IMAGE[lang];
  const shareTitle = absoluteTitle ? title : `${title}${TITLE_SUFFIX[lang]}`;
  // A custom image has its own size, so no dimensions are declared for it.
  const ogImage = customImage ? { url: image, alt: shareTitle } : { url: image, width: 1200, height: 630, alt: shareTitle };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: bilingual ? bilingualAlternates(enPath, lang) : { canonical: path },
    openGraph: {
      type: ogType,
      url: `${SITE_URL}${path}`,
      siteName: SITE_NAME[lang],
      locale: lang === 'en' ? 'en_AE' : 'ar_AE',
      title: shareTitle,
      description,
      images: [ogImage],
    },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: [image] },
  };
}

export const v3Viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B0A0D',
  colorScheme: 'dark',
};

export function baseMetadata(lang: Lang): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: 'Itqan', template: lang === 'en' ? '%s · Itqan' : '%s · إتقان' },
    applicationName: 'Itqan',
    creator: 'Itqan Studio FZ-LLC',
    publisher: 'Itqan Studio FZ-LLC',
    icons: { icon: [{ url: '/v3/icon.svg', type: 'image/svg+xml' }], apple: '/v3/apple-touch-icon.png' },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  };
}

/** Organization JSON-LD for the v3 site. Facts only: names, places and public profiles. */
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

function organizationNode(lang: Lang): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: lang === 'en' ? 'Itqan' : 'إتقان',
    alternateName: ['Itqan Studio', 'إتقان'],
    legalName: 'Itqan Studio FZ-LLC',
    url: SITE_URL,
    logo: `${SITE_URL}/v3/icon.svg`,
    email: STUDIO_EMAIL,
    description:
      'Itqan builds AI agents for operations, supply chain and customer teams in manufacturing, retail and food and beverage, and runs them inside the client’s own cloud account.',
    address: { '@type': 'PostalAddress', addressLocality: 'Ras Al Khaimah', addressCountry: 'AE' },
    location: [
      { '@type': 'Place', name: 'Dubai, United Arab Emirates' },
      { '@type': 'Place', name: 'Gothenburg, Sweden' },
    ],
    founder: [
      { '@type': 'Person', '@id': 'https://shareefi.co/#person', name: 'Ibrahim Shareef', url: 'https://shareefi.co', jobTitle: 'Founder and CEO' },
      { '@type': 'Person', '@id': `${SITE_URL}/#cofounder`, name: 'Bisma Aslam', jobTitle: 'Co-founder' },
    ],
    areaServed: [
      { '@type': 'Country', name: 'United Arab Emirates' },
      { '@type': 'Country', name: 'Sweden' },
    ],
    knowsLanguage: ['ar', 'en', 'sv'],
    sameAs: ['https://www.linkedin.com/company/110338926/', 'https://www.instagram.com/madebyitqan/'],
  };
}

/**
 * One @graph for the main site: the website, the organization and one Service per
 * "What we build" tile. Facts only: no prices, ratings or reviews.
 */
export function siteGraphLd(t: SiteDict): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: SITE_URL,
        name: 'Itqan',
        inLanguage: ['en', 'ar'],
        publisher: { '@id': ORGANIZATION_ID },
      },
      organizationNode(t.lang),
      ...t.build.tiles.map((tile) => ({
        '@type': 'Service',
        name: tile.title,
        description: tile.body,
        inLanguage: t.lang,
        provider: { '@id': ORGANIZATION_ID },
      })),
    ],
  };
}

const CRUMB_LABELS: Record<Lang, { home: string; work: string }> = {
  en: { home: 'Home', work: 'Work' },
  ar: { home: 'الرئيسية', work: 'أعمالنا' },
};

/** Home > Work > the case, with the language's own paths. */
export function caseBreadcrumbLd(lang: Lang, slug: string, name: string): Record<string, unknown> {
  const prefix = lang === 'en' ? '' : '/ar';
  const labels = CRUMB_LABELS[lang];
  return breadcrumbLd([
    { name: labels.home, path: lang === 'en' ? '/' : '/ar' },
    { name: labels.work, path: lang === 'en' ? '/#work' : '/ar#work' },
    { name, path: `${prefix}/work/${slug}` },
  ]);
}

/** Escape a JSON-LD payload for safe inlining in a script tag. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
