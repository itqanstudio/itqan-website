import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cameFromHome, caseCardHref, caseCardId, caseCarryName, homePath } from './carry';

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
