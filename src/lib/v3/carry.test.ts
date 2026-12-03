import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOOK_CARRY_NAME, cameFromHome, caseCardHref, caseCardId, caseCarryName, homePath, isPlainClick, leadsToThisPage } from './carry';

const ORIGIN = 'https://itqanstudio.com';

describe('case carry names', () => {
  it('gives each case its own name for the picture and for the title', () => {
    const names = ['millow', 'nexilink'].flatMap((slug) => [caseCarryName(slug, 'image'), caseCarryName(slug, 'title')]);
    expect(new Set(names).size).toBe(names.length);
    expect(caseCarryName('millow', 'image')).toBe('case-millow-image');
  });

  it('points the way back at the card, in both languages', () => {
    expect(caseCardHref('en', 'millow')).toBe(`/#${caseCardId('millow')}`);
    expect(caseCardHref('ar', 'nexilink')).toBe(`/ar#${caseCardId('nexilink')}`);
    expect(homePath('en')).toBe('/');
    expect(homePath('ar')).toBe('/ar');
  });

});

describe('cameFromHome', () => {
  it('is true when the entry before this one is the home page', () => {
    expect(cameFromHome(`${ORIGIN}/`, '', ORIGIN, '/', 2)).toBe(true);
    expect(cameFromHome(`${ORIGIN}/#work`, '', ORIGIN, '/', 2)).toBe(true);
    expect(cameFromHome(`${ORIGIN}/ar`, '', ORIGIN, '/ar', 2)).toBe(true);
    expect(cameFromHome(`${ORIGIN}/ar/`, '', ORIGIN, '/ar', 2)).toBe(true);
  });

  it('is false when the entry before this one is another page, whatever linked here', () => {
    expect(cameFromHome(`${ORIGIN}/work/millow`, `${ORIGIN}/`, ORIGIN, '/', 2)).toBe(false);
    expect(cameFromHome(`${ORIGIN}/ar`, `${ORIGIN}/`, ORIGIN, '/', 2)).toBe(false);
    expect(cameFromHome('https://www.google.com/', `${ORIGIN}/`, ORIGIN, '/', 2)).toBe(false);
  });

  it('is false when the browser says there is no entry to go back to', () => {
    expect(cameFromHome(null, `${ORIGIN}/`, ORIGIN, '/', 2)).toBe(false);
  });

  it('falls back to the linking page only when the browser cannot tell', () => {
    expect(cameFromHome(undefined, `${ORIGIN}/`, ORIGIN, '/', 2)).toBe(true);
    expect(cameFromHome(undefined, `${ORIGIN}/work/nexilink`, ORIGIN, '/', 2)).toBe(false);
    expect(cameFromHome(undefined, 'https://www.linkedin.com/feed/', ORIGIN, '/', 2)).toBe(false);
    expect(cameFromHome(undefined, '', ORIGIN, '/', 2)).toBe(false);
  });

  it('never trusts the linking page in a tab with nothing to go back to (a card opened in a new tab)', () => {
    expect(cameFromHome(undefined, `${ORIGIN}/`, ORIGIN, '/', 1)).toBe(false);
    // The browser's own answer does not need the count.
    expect(cameFromHome(`${ORIGIN}/`, '', ORIGIN, '/', 1)).toBe(true);
  });

  it('is false for an address it cannot read', () => {
    expect(cameFromHome('http://[bad', '', ORIGIN, '/', 2)).toBe(false);
  });
});

describe('a click that changes the page', () => {
  const plain = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

  it('is a left click with no key held', () => {
    expect(isPlainClick(plain)).toBe(true);
  });

  it('is not a middle click or a click that opens a new tab, a new window or a download', () => {
    expect(isPlainClick({ ...plain, button: 1 })).toBe(false);
    for (const key of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey'] as const) expect(isPlainClick({ ...plain, [key]: true })).toBe(false);
  });
});

describe('a link to the page that is already open', () => {
  it('is the same path, whatever the query, the hash or a closing slash', () => {
    expect(leadsToThisPage('/book', `${ORIGIN}/book`)).toBe(true);
    expect(leadsToThisPage('/book?topic=security', `${ORIGIN}/book/`)).toBe(true);
    expect(leadsToThisPage('/ar/book#top', `${ORIGIN}/ar/book?with=ibrahim`)).toBe(true);
  });

  it('is not another page, another language or another site', () => {
    expect(leadsToThisPage('/book', `${ORIGIN}/`)).toBe(false);
    expect(leadsToThisPage('/ar/book', `${ORIGIN}/book`)).toBe(false);
    expect(leadsToThisPage('https://example.com/book', `${ORIGIN}/book`)).toBe(false);
  });

  it('is false for an address it cannot read', () => {
    expect(leadsToThisPage('/book', 'not an address')).toBe(false);
  });
});

describe('the booking buttons', () => {
  const read = (file: string) => readFileSync(path.resolve(__dirname, '../../components/v3', file), 'utf8');
  const bookCss = readFileSync(path.resolve(__dirname, '../../styles/v3/book.css'), 'utf8');

  it('are plain links through BookLink on every page, never next/link, so the browser can carry them', () => {
    for (const file of ['sections.tsx', 'sections-company.tsx', 'CasePage.tsx', 'Nav.tsx', 'NotFound.tsx']) {
      const source = read(file);
      expect(source, file).toContain('<BookLink ');
      expect(source, file).not.toMatch(/<Link [^>]*(bookHref|\/book)/);
    }
    expect(read('BookLink.tsx')).toMatch(/<a ref=\{ref\} href=\{href\}/);
  });

  it('share one name with the booking panel, which the page it opens opts in for', () => {
    expect(BOOK_CARRY_NAME).toBe('book-cta');
    expect(bookCss).toContain(`.bk-card { view-transition-name: ${BOOK_CARRY_NAME}; }`);
    for (const file of ['booking/BookPage.tsx', 'NotFound.tsx']) expect(read(file), file).toContain("import '@/styles/v3/carry-opt-in.css';");
  });

  it('leave the phone menu\'s button out: it is on its way out as it is pressed', () => {
    expect(read('Nav.tsx')).toMatch(/<BookLink carry=\{false\}[^>]*onClick=\{\(\) => setOpen\(false\)\}/);
  });

  it('style the move in the site-wide sheet, so the way back (a page without book.css) looks the same', () => {
    const siteCss = readFileSync(path.resolve(__dirname, '../../styles/v3/site.css'), 'utf8');
    expect(bookCss).not.toContain('::view-transition');
    const group = siteCss.match(/::view-transition-group\(book-cta\) \{[^}]*animation-duration: ([\d.]+)s[^}]*\}/);
    expect(group).not.toBeNull();
    expect(Number(group?.[1])).toBeLessThanOrEqual(0.5);
    // Neither side is stretched: each keeps its size at the starting corner, mirrored in Arabic.
    expect(siteCss).toMatch(/::view-transition-new\(book-cta\) \{[^}]*object-fit: none; object-position: left top;/);
    expect(siteCss).toMatch(/:root\[dir='rtl'\]::view-transition-new\(book-cta\) \{ object-position: right top; \}/);
  });

  it('never take the name on a link that opens elsewhere or downloads', () => {
    expect(read('BookLink.tsx')).toMatch(/if \(\(target && target !== '_self'\) \|\| download\) return;/);
  });
});

describe('the pages that carry', () => {
  const read = (file: string) => readFileSync(path.resolve(__dirname, '../../components/v3', file), 'utf8');
  const css = readFileSync(path.resolve(__dirname, '../../styles/v3/site.css'), 'utf8');

  it('both import the opt-in, which asks for it only when motion is welcome', () => {
    for (const file of ['HomePage.tsx', 'CasePage.tsx']) expect(read(file)).toContain("import '@/styles/v3/carry-opt-in.css';");
    const optIn = readFileSync(path.resolve(__dirname, '../../styles/v3/carry-opt-in.css'), 'utf8');
    expect(optIn).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*@view-transition \{ navigation: auto; \}\s*\}/);
    // Site-wide styles never opt in: that would cross-fade every page load on the site.
    expect(css).not.toContain('@view-transition');
  });

  it('name the same two parts on the card and on the case page', () => {
    for (const file of ['sections-company.tsx', 'CasePage.tsx']) {
      const source = read(file);
      expect(source).toContain("caseCarryName(c.slug, 'image')");
      expect(source).toContain("caseCarryName(c.slug, 'title')");
    }
  });

  it('reach a case page by a plain link, never next/link, so the browser can carry it', () => {
    expect(read('sections-company.tsx')).toMatch(/<a className="case-link" href=\{`\$\{prefix\}\/work\/\$\{c\.slug\}`\}>/);
    expect(read('CasePage.tsx')).toMatch(/<a className="btn" href=\{`\$\{prefix\}\/work\/\$\{next\.slug\}`\}>/);
    expect(read('CasePage.tsx')).not.toContain('<Link className="btn" href={`${prefix}/work/');
  });

  it('put the button\'s words inside the card\'s one link, and keep the nav above the moving picture', () => {
    const card = read('sections-company.tsx');
    expect(card).toMatch(/<span className="sr-only" lang=\{t\.lang\} dir=\{t\.dir\}>\s*\. \{s\.read\}\s*<\/span>\s*<\/a>/);
    expect(css).toContain('::view-transition-group(site-nav) { z-index: 1; }');
  });

  it('never stretch a picture and keep the transition under half a second', () => {
    expect(css).toMatch(/::view-transition-new\(\.case-image\) \{ height: 100%; object-fit: cover; \}/);
    const durations = [...css.matchAll(/::view-transition[^{]*\{[^}]*animation-duration: ([\d.]+)s/g)].map((m) => Number(m[1]));
    expect(durations.length).toBeGreaterThan(0);
    for (const seconds of durations) expect(seconds).toBeLessThanOrEqual(0.5);
  });
});
