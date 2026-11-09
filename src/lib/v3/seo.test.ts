import { describe, expect, it } from 'vitest';
import { ar } from '@/content/v3/ar';
import { auditCopy, bookingCopyFor } from '@/content/v3/booking-audit';
import { en } from '@/content/v3/en';
import { counterpartPath, pageMeta, siteGraphLd, caseBreadcrumbLd, SITE_URL } from './seo';

describe('counterpartPath', () => {
  it('maps a bilingual English page to its Arabic twin and back', () => {
    expect(counterpartPath('/', 'en')).toBe('/ar');
    expect(counterpartPath('/book', 'en')).toBe('/ar/book');
    expect(counterpartPath('/ar/book', 'ar')).toBe('/book');
    expect(counterpartPath('/ar', 'ar')).toBe('/');
  });

  it('drops the query and the hash', () => {
    expect(counterpartPath('/book?topic=security#form', 'en')).toBe('/ar/book');
  });

  it.each(['/privacy', '/terms', '/cookies', '/feedback', '/support', '/thank-you'])(
    'sends the English-only page %s to the Arabic home page',
    (path) => {
      expect(counterpartPath(path, 'en')).toBe('/ar');
    },
  );

  it('treats every lead-magnet page as English only', () => {
    expect(counterpartPath('/magnet/founder-os-diagnostic', 'en')).toBe('/ar');
    expect(counterpartPath('/magnet/founder-os-diagnostic?utm_source=x', 'en')).toBe('/ar');
  });

  it('does not treat a path that only starts with an English-only name as English only', () => {
    expect(counterpartPath('/supporting', 'en')).toBe('/ar/supporting');
    expect(counterpartPath('/magnet', 'en')).toBe('/ar/magnet');
  });
});

describe('pageMeta share tags', () => {
  const base = { title: 'Book a call', description: 'd', enPath: '/book' };

  it('carries the title suffix into og:title and twitter:title in English', () => {
    const m = pageMeta({ lang: 'en', ...base });
    expect(m.openGraph?.title).toBe('Book a call · Itqan');
    expect(m.twitter?.title).toBe('Book a call · Itqan');
  });

  it('carries the Arabic suffix in Arabic', () => {
    const m = pageMeta({ lang: 'ar', ...base });
    expect(m.openGraph?.title).toBe('Book a call · إتقان');
  });

  it('keeps an absolute title as it is', () => {
    const m = pageMeta({ lang: 'en', ...base, absoluteTitle: true });
    expect(m.openGraph?.title).toBe('Book a call');
  });

  it('names the site in Arabic on Arabic pages', () => {
    expect(pageMeta({ lang: 'ar', ...base }).openGraph?.siteName).toBe('إتقان');
    expect(pageMeta({ lang: 'en', ...base }).openGraph?.siteName).toBe('Itqan');
  });

  it('can be an article with its own image', () => {
    const m = pageMeta({ lang: 'en', ...base, ogType: 'article', image: '/v3/img/millow-cover.jpg' });
    expect((m.openGraph as { type?: string }).type).toBe('article');
    expect(JSON.stringify(m.openGraph?.images)).toContain('/v3/img/millow-cover.jpg');
    expect(JSON.stringify(m.twitter?.images)).toContain('/v3/img/millow-cover.jpg');
  });

  it('defaults to a website with the shared image', () => {
    const m = pageMeta({ lang: 'en', ...base });
    expect((m.openGraph as { type?: string }).type).toBe('website');
    expect(JSON.stringify(m.openGraph?.images)).toContain('/v3/og-en.png');
  });
});

describe('descriptions', () => {
  const all = [
    en.meta.description,
    ar.meta.description,
    ...Object.values(en.cases).map((c) => c.metaDescription),
    ...Object.values(ar.cases).map((c) => c.metaDescription),
    bookingCopyFor('en', 'audit').metaDescription,
    bookingCopyFor('ar', 'audit').metaDescription,
    bookingCopyFor('en', 'briefing').metaDescription,
    bookingCopyFor('ar', 'briefing').metaDescription,
  ];
  it.each(all.map((d) => [d.slice(0, 40), d]))('fits a search snippet: %s', (_k, d) => {
    expect(d.length).toBeLessThanOrEqual(155);
  });
});

describe('titles that carry a search term', () => {
  it('names the briefing and the two case studies', () => {
    expect(bookingCopyFor('en', 'briefing').metaTitle).toBe('Book a free 30-minute AI briefing');
    expect(bookingCopyFor('ar', 'briefing').metaTitle).toBe('احجز جلسة تعريفية مجانية عن الذكاء الاصطناعي');
    expect(en.cases.millow.metaTitle).toBe('Millow case study: a two-language website released every week');
    expect(ar.cases.millow.metaTitle).toBe('دراسة حالة Millow: موقع بلغتين يُطلق كل أسبوع');
    expect(en.cases.nexilink.metaTitle).toBe('Nexilink case study: a product built in three weeks');
    expect(ar.cases.nexilink.metaTitle).toBe('دراسة حالة Nexilink: منتج بُني في ثلاثة أسابيع');
  });

  it('does not put the brand in a title the template already suffixes', () => {
    for (const t of [en.cases.millow.metaTitle, en.cases.nexilink.metaTitle, auditCopy.en.placesOpen]) {
      expect(t).not.toMatch(/· Itqan/);
    }
  });
});

describe('caseBreadcrumbLd', () => {
  it('lists Home, Work and the case in English', () => {
    const ld = caseBreadcrumbLd('en', 'millow', 'Millow') as { itemListElement: { position: number; name: string; item: string }[] };
    expect(ld.itemListElement.map((i) => i.name)).toEqual(['Home', 'Work', 'Millow']);
    expect(ld.itemListElement.map((i) => i.item)).toEqual([`${SITE_URL}/`, `${SITE_URL}/#work`, `${SITE_URL}/work/millow`]);
    expect(ld.itemListElement.map((i) => i.position)).toEqual([1, 2, 3]);
  });

  it('uses Arabic names and /ar paths in Arabic', () => {
    const ld = caseBreadcrumbLd('ar', 'nexilink', 'Nexilink') as { itemListElement: { name: string; item: string }[] };
    expect(ld.itemListElement.map((i) => i.item)).toEqual([`${SITE_URL}/ar`, `${SITE_URL}/ar#work`, `${SITE_URL}/ar/work/nexilink`]);
    expect(ld.itemListElement[0].name).toBe('الرئيسية');
    expect(ld.itemListElement[2].name).toBe('Nexilink');
  });
});

describe('siteGraphLd', () => {
  type Node = Record<string, unknown> & { '@type': string; '@id'?: string };
  const graph = (t: typeof en) => (siteGraphLd(t) as { '@graph': Node[] })['@graph'];

  it('is one graph with a website, the organization and one service per build tile', () => {
    const g = graph(en);
    expect(g.filter((n) => n['@type'] === 'WebSite')).toHaveLength(1);
    expect(g.filter((n) => n['@type'] === 'Organization')).toHaveLength(1);
    const services = g.filter((n) => n['@type'] === 'Service');
    expect(services.map((s) => s.name)).toEqual(en.build.tiles.map((t) => t.title));
    expect(services.map((s) => s.description)).toEqual(en.build.tiles.map((t) => t.body));
    for (const s of services) expect(s.provider).toEqual({ '@id': `${SITE_URL}/#organization` });
  });

  it('wires the website to both languages and to the organization', () => {
    const site = graph(en).find((n) => n['@type'] === 'WebSite')!;
    expect(site['@id']).toBe(`${SITE_URL}/#website`);
    expect(site.inLanguage).toEqual(['en', 'ar']);
    expect(site.publisher).toEqual({ '@id': `${SITE_URL}/#organization` });
  });

  it('serves the United Arab Emirates and Sweden', () => {
    const org = graph(en).find((n) => n['@type'] === 'Organization')!;
    expect(org.areaServed).toEqual([
      { '@type': 'Country', name: 'United Arab Emirates' },
      { '@type': 'Country', name: 'Sweden' },
    ]);
  });

  it('gives the founders ids and keeps their names', () => {
    const org = graph(en).find((n) => n['@type'] === 'Organization')!;
    const founders = org.founder as Record<string, unknown>[];
    expect(founders[0]).toMatchObject({ '@id': 'https://shareefi.co/#person', url: 'https://shareefi.co', name: 'Ibrahim Shareef' });
    expect(founders[1]).toMatchObject({ '@id': `${SITE_URL}/#cofounder`, name: 'Bisma Aslam' });
  });

  it('carries no prices, ratings or reviews', () => {
    const json = JSON.stringify(siteGraphLd(en));
    expect(json).not.toMatch(/"(offers|price|priceCurrency|aggregateRating|review)"/);
  });
});
