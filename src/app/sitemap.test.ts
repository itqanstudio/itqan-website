import { describe, expect, it } from 'vitest';
import sitemap from './sitemap';

const entries = sitemap();
const byUrl = (url: string) => entries.find((e) => e.url === url);

describe('sitemap', () => {
  it('gives every bilingual page an x-default that points at the English URL', () => {
    for (const path of ['', '/book', '/audit', '/work/millow', '/work/nexilink']) {
      for (const url of [`https://itqanstudio.com${path}`, `https://itqanstudio.com/ar${path}`]) {
        const e = byUrl(url);
        expect(e, url).toBeDefined();
        const langs = e!.alternates?.languages as Record<string, string>;
        expect(langs['x-default']).toBe(`https://itqanstudio.com${path}`);
        expect(langs.en).toBe(`https://itqanstudio.com${path}`);
      }
    }
  });

  it('drops /support', () => {
    expect(entries.some((e) => e.url.endsWith('/support'))).toBe(false);
  });

  it('lists only the brand portal root', () => {
    const brand = entries.filter((e) => e.url.includes('/brand'));
    expect(brand.map((e) => e.url)).toEqual(['https://itqanstudio.com/brand']);
  });

  it('dates each page by when it last changed', () => {
    const date = (url: string) => byUrl(url)?.lastModified;
    expect(date('https://itqanstudio.com')).toBe('2026-11-10');
    expect(date('https://itqanstudio.com/ar')).toBe('2026-11-10');
    expect(date('https://itqanstudio.com/book')).toBe('2026-11-10');
    expect(date('https://itqanstudio.com/work/millow')).toBe('2026-11-10');
    expect(date('https://itqanstudio.com/ar/work/nexilink')).toBe('2026-11-10');
    expect(date('https://itqanstudio.com/audit')).toBe('2026-11-10');
    expect(date('https://itqanstudio.com/privacy')).toBe('2026-10-08');
    expect(date('https://itqanstudio.com/brand')).toBe('2026-10-08');
  });
});
